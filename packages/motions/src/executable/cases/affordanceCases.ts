import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanOperateDrive,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAffordance } from "../../affordance/AutoMovieMotionHumanAffordance";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { prepareFrame as humanHandPrepareFrame } from "../../internal/hand-placement/human-hand/prepareFrame";
import { prepare as operateStatePrepare } from "../../internal/object-affordances/operation/operate-state/prepare";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { prepareMotionCaseSocket } from "./internal/prepareMotionCaseSocket";

/*
 * Capture cases of the articulated affordances family, each from quiet standing
 * with the right hand, every part within the 2010 ADA hardware band (865 to
 * 1220 mm, 404.2.7) or at a drawer's height:
 *
 * - `affordance-button`: a lift button at 1.1 m pressed 5 mm;
 * - `affordance-knob`: a door knob at 0.95 m turned 90 degrees;
 * - `affordance-drawer`: a drawer handle at 0.85 m, 0.5 m ahead, pulled 0.25 m,
 *   which a planted performer leans into and straightens from;
 * - `affordance-door`: a door handle at 1.0 m, 0.75 m from its hinge and 0.7 m
 *   ahead, pulled open 35 degrees: as far as the leaf swings before its handle
 *   comes within 0.27 m of a performer who does not step back (the law's stated
 *   gap), reached with a lean at the start.
 *
 * Every case reports foot slip at most 5 mm and no range-of-motion overshoot.
 * Beyond that, from `ready` to `relax` the hand's surface (the index fingertip
 * on the button, the grip elsewhere) stays within 10 mm of the part's place as
 * the mechanism moves it (the issue's handle bound; on the knob this is the
 * knob's axis), and the button's tip travels along the button's axis within 2
 * degrees (the issue's press bound). The knob also reports the hand's roll
 * about its axis against the turn, within 10 degrees (provisional).
 * Parameter bodies: The sweep bodies; `m-average` when absent.
 * Returns: The cases.
 */
export function* affordanceCases(
  bodies: readonly string[] = ["m-average"],
): Iterable<IMotionCaptureCase> {
  const out: IMotionCaptureCase[] = [];
  const towardPerformer: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };
  for (const id of bodies) {
    const who: FamilyCaseKit.IBody = FamilyCaseKit.body(id);
    const suffix: string = bodies.length === 1 ? "" : `-${id}`;
    function at(x: number, y: number, z: number) {
      return {
        kind: "point" as const,
        at: { x, y, z },
        frame: "world" as const,
        normal: towardPerformer,
      };
    }
    const mechanisms: [
      string,
      Exclude<
        IAutoMovieMotionHumanOperate.IMechanism,
        IAffordanceCasesMechanismsItem
      >,
    ][] = [
      ["button", { kind: "button", at: at(-0.15, 1.1, 0.5) }],
      ["knob", { kind: "knob", at: at(-0.2, 0.95, 0.5), turn: 90 }],
      ["drawer", { kind: "slider", at: at(-0.15, 0.85, 0.5), travel: 0.25 }],
      [
        "door",
        {
          kind: "hinge",
          at: at(-0.2, 1.0, 0.7),
          hinge: {
            kind: "point",
            at: { x: 0.55, y: 1.0, z: 0.7 },
            frame: "world",
          },
          swing: 35,
        },
      ],
    ];
    for (const [label, mechanism] of mechanisms) {
      const performance: IAutoMovieMotionHumanPerformance.IView =
        FamilyCaseKit.perform(
          "affordance",
          [{ subject: "a", body: who.body }],
          AutoMovieMotionHumanChain.subject("a").play({
            name: "operate",
            template: AutoMovieMotionHumanAffordance.operate,
            params: { kind: mechanism },
          }).node,
        );
      const ready: number = FamilyCaseKit.event(performance, "ready");
      const start: number = FamilyCaseKit.event(performance, "strokeStart");
      const end: number = FamilyCaseKit.event(performance, "strokeEnd");
      const relax: number = FamilyCaseKit.event(performance, "relax");
      if (mechanism.at.kind !== "point") continue;
      const rest = {
        point: mechanism.at.at,
        normal: towardPerformer,
      };
      const hinge: IAutoMovieMotionHumanOperateDrive.IHinge | undefined =
        mechanism.kind === "hinge" && mechanism.hinge?.kind === "point"
          ? { point: mechanism.hinge.at }
          : undefined;
      function progress(t: number): number {
        return t <= start ? 0 : t >= end ? 1 : (t - start) / (end - start);
      }
      const bonesOf: ReturnType<typeof performance.bones> =
        performance.bones("a");
      // The hand's surface by film second, prepared for the mechanism.
      const tip: ReturnType<typeof humanHandPrepareFrame> =
        humanHandPrepareFrame(who.body, "right", "indexTip", "point");
      const grip: ReturnType<typeof prepareMotionCaseSocket> =
        prepareMotionCaseSocket(who.body, performance, "a", "gripRight");
      function surfaceAt(t: number): IAutoMovieVector3 {
        return mechanism.kind === "button" ? tip(bonesOf(t)).point : grip(t);
      }
      const stateAt: ReturnType<typeof operateStatePrepare> =
        operateStatePrepare(mechanism, rest, hinge);
      // The plan moves the part on the clock's minimum-jerk progress.
      function smooth(t: number): number {
        const u: number = progress(t);
        return u * u * u * (10 - 15 * u + 6 * u * u);
      }
      let worst: IAffordanceCasesWorst = { value: 0, time: ready };
      for (let t: number = ready; t <= relax + 1e-9; t += 1 / 24) {
        const want: IAutoMovieVector3 = stateAt(smooth(t)).point;
        const gap: number = AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(surfaceAt(t), want),
        );
        if (gap > worst.value) worst = { value: gap, time: t };
      }
      const verdicts: IMotionCaptureCase.IVerdict[] = [
        ...everydayVerdicts.standard(performance, "a", who.body),
        {
          name: "hand on the moving part within 10 mm",
          passed: worst.value <= 0.01,
          detail: `${(worst.value * 1000).toFixed(1)} mm, worst at ${worst.time.toFixed(2)} s`,
        },
      ];
      if (mechanism.kind === "button") {
        const travel: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          surfaceAt(end),
          surfaceAt(start),
        );
        const angle: number =
          AutoMovieEngineVector3.length(travel) < 1e-6
            ? 180
            : (Math.acos(
                Math.max(
                  -1,
                  Math.min(
                    1,
                    AutoMovieEngineVector3.dot(
                      AutoMovieEngineVector3.normalize(travel),
                      {
                        x: 0,
                        y: 0,
                        z: 1,
                      },
                    ),
                  ),
                ),
              ) *
                180) /
              Math.PI;
        verdicts.push(
          everydayVerdicts.within(
            "press along the button's axis",
            angle,
            2,
            "deg",
          ),
        );
      }
      if (mechanism.kind === "knob") {
        function turn(t: number) {
          return bonesOf(t)[AutoMovieEngineBoneIndex.rightHand]!.worldRotation;
        }
        // The shorter of the two quaternions of one rotation (w >= 0), so a
        // turn reads within a half circle either way and not as its
        // complement past it.
        const raw: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
          turn(end),
          AutoMovieEngineQuaternion.inverse(turn(start)),
        );
        const delta: IAutoMovieQuaternion =
          raw.w < 0 ? { x: -raw.x, y: -raw.y, z: -raw.z, w: -raw.w } : raw;
        const twist: number =
          (2 *
            Math.atan2(
              AutoMovieEngineVector3.dot(
                { x: delta.x, y: delta.y, z: delta.z },
                towardPerformer,
              ),
              delta.w,
            ) *
            180) /
          Math.PI;
        verdicts.push(
          FamilyCaseKit.band(
            "hand's roll about the knob's axis",
            Math.abs(twist),
            80,
            100,
            "deg",
          ),
        );
      }
      out.push({
        name: `affordance-${label}${suffix}`,
        times: FamilyCaseKit.times(performance, 0.2, [
          [ready, "ready"],
          [end, "strokeEnd"],
        ]),
        performers: [FamilyCaseKit.figure(performance, who.man)],
        targets: [{ at: rest.point, radius: 0.025, color: 0xd04040 }],
        verdicts,
      });
    }
    // Release this body's performances before the next body is built.
    yield* out.splice(0);
  }
  yield* out;
}

/*
 * The record of `IAffordanceCasesWorst`'s site.
 */
type IAffordanceCasesWorst = { value: number; time: number };

/*
 * The record of `IAffordanceCasesMechanismsItem`'s site.
 */
type IAffordanceCasesMechanismsItem = { kind: "insert" };

import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanClimbLadder,
  IAutoMovieMotionHumanLadder,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { RUNG as CLIMB_LADDER_RUNG } from "../../internal/action-preparation/climb-ladder/RUNG";
import { template as climbLadderTemplate } from "../../internal/action-preparation/climb-ladder/template";
import { prepareRung as humanLadderPrepareRung } from "../../internal/climbing/human-ladder/prepareRung";
import { prepareHumanFootSockets } from "../../internal/foot-support/prepareHumanFootSockets";
import { prepareHumanFrameLocal } from "../../internal/reference-frames/prepareHumanFrameLocal";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { climbCaseLadder } from "./internal/climbCaseLadder";
import { everydayVerdicts } from "./internal/everydayVerdicts";

/*
 * Capture cases of the climbing family: `climb-ladder`, three rungs of a fixed
 * ladder with 0.3 m spacing (OSHA 1910.23) in the four-beat pattern, from quiet
 * standing before it; the ladder is a fixture prop whose rungs stand 0.35 m
 * ahead of the climber's feet.
 *
 * It reports foot slip at most 5 mm in the plant windows and no range-of-motion
 * overshoot; each gripping hand's grip socket within 10 mm of its rung's axis
 * through its grip windows (the issue's hand-on-rung bound), with its index and
 * middle distal joints off the rung's surface by no more than the finger's
 * depth there (its intermediate phalanx's diameter on the body); and, from
 * `handsOn` on, at least three limbs on the ladder at every frame (Jensen and
 * Holland 2020's three points of control), a hand counting within 15 mm of a
 * rung's axis and a foot with a sole socket within 15 mm of a rung's top or the
 * floor.
 * Parameter bodies: The sweep bodies; `m-average` when absent.
 * Returns: The cases.
 */
export function* climbCases(
  bodies: readonly string[] = ["m-average"],
): Iterable<IMotionCaptureCase> {
  const out: IMotionCaptureCase[] = [];
  for (const id of bodies) {
    const who: FamilyCaseKit.IBody = FamilyCaseKit.body(id);
    const suffix: string = bodies.length === 1 ? "" : `-${id}`;
    const params: IAutoMovieMotionHumanClimbLadder.IParams = {
      ladder: "ladder",
      rungs: 3,
    };
    const performance: IAutoMovieMotionHumanPerformance.IView =
      FamilyCaseKit.perform(
        "climb",
        [{ subject: "a", body: who.body }],
        AutoMovieMotionHumanChain.subject("a").play({
          name: "climbLadder",
          template: climbLadderTemplate,
          params,
        }).node,
        [climbCaseLadder()],
      );
    const segment = performance.segments("a")[0]!;
    const bonesOf: ReturnType<typeof performance.bones> =
      performance.bones("a");
    const ladder: IAutoMovieMotionHumanLadder.ILadder = (
      segment.motion as IAutoMovieMotionHumanClimbLadder.IPrepared
    ).ladder;
    const local: ReturnType<typeof prepareHumanFrameLocal> =
      prepareHumanFrameLocal(ladder.frame);
    const rung: ReturnType<typeof humanLadderPrepareRung> =
      humanLadderPrepareRung(ladder);
    const sockets: Record<
      AutoMovieHumanSide,
      ReturnType<typeof prepareHumanFootSockets>
    > = {
      left: prepareHumanFootSockets(who.body, "left"),
      right: prepareHumanFootSockets(who.body, "right"),
    };
    // Each hand's grip socket place, prepared once with the bone it rides.
    const grips: Record<
      AutoMovieHumanSide,
      {
        bone: number;
        place: ReturnType<
          typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
        >;
      }
    > = {
      left: gripPlace("left"),
      right: gripPlace("right"),
    };
    function gripPlace(side: AutoMovieHumanSide): {
      bone: number;
      place: ReturnType<
        typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
      >;
    } {
      const frame =
        who.body.surfaces.sockets[side === "left" ? "gripLeft" : "gripRight"];
      return {
        bone: AutoMovieCoreBoneIndex[frame.bone],
        place:
          AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
            frame,
          ),
      };
    }

    // Distance of a point to the nearest rung's axis, and height over its top.
    function toRung(p: IAutoMovieVector3): number {
      const q: IAutoMovieVector3 = local(p);
      const i: number = Math.max(1, Math.round(q.y / ladder.spacing));
      return Math.hypot(q.y - i * ladder.spacing, q.z - ladder.ahead);
    }
    function onTop(p: IAutoMovieVector3): number {
      const q: IAutoMovieVector3 = local(p);
      if (Math.abs(q.z - ladder.ahead) > 0.05) return Math.abs(q.y);
      const i: number = Math.round(q.y / ladder.spacing);
      return Math.abs(q.y - (i * ladder.spacing + CLIMB_LADDER_RUNG));
    }
    function grip(side: AutoMovieHumanSide, t: number): IAutoMovieVector3 {
      return grips[side].place(bonesOf(t)[grips[side].bone]!).point;
    }
    function timeOf(ratio: number): number {
      return segment.offset + ratio * segment.motion.end;
    }

    let held: IClimbCasesHeld = { value: 0, where: "none" };
    // The closed fingers wrap the rung: each gripping hand's index and middle
    // distal joints stand off the rung's surface by at most the finger's own
    // depth there (its intermediate phalanx's diameter on this body); an open
    // hand leaves them a finger's length off it.
    const depth: (bone: string) => number = (bone: string): number =>
      2 *
      Math.max(
        ...who.body.colliders.segments
          .filter((s): boolean => s.bone === bone)
          .flatMap((s) => s.shapes)
          .map((shape): number =>
            shape.kind === "capsule" || shape.kind === "sphere" ? shape.radius : 0,
          ),
      );
    // The worst stand-off beyond the finger's depth.
    let wrapped: IClimbCasesHeld = { value: 0, where: "none" };
    for (const c of segment.motion.contacts) {
      if (c.kind !== "grip") continue;
      const side: AutoMovieHumanSide = c.part === "leftHand" ? "left" : "right";
      for (
        let t: number = timeOf(c.start);
        t <= timeOf(c.end) + 1e-9;
        t += 1 / 24
      ) {
        const d: number = toRung(grip(side, t));
        if (d > held.value)
          held = { value: d, where: `${side} at ${t.toFixed(2)} s` };
        const bones = bonesOf(t);
        for (const digit of ["Index", "Middle"] as const) {
          const finger: number = depth(`${side}${digit}Intermediate`);
          const off: number =
            toRung(
              bones[AutoMovieCoreBoneIndex[`${side}${digit}Distal`]]!
                .worldPosition,
            ) - ladder.radius;
          if (off - finger > wrapped.value || wrapped.where === "none")
            wrapped = {
              value: off - finger,
              where: `${side} ${digit.toLowerCase()} at ${t.toFixed(2)} s, finger depth ${(finger * 1000).toFixed(1)} mm`,
            };
        }
      }
    }
    const handsOn: number = FamilyCaseKit.event(performance, "handsOn");
    let fewest: IClimbCasesFewest = {
      value: Infinity,
      time: handsOn,
    };
    for (let t: number = handsOn; t <= performance.end + 1e-9; t += 1 / 24) {
      const bones = bonesOf(t);
      let count: number = 0;
      for (const side of ["left", "right"] as const) {
        if (toRung(grip(side, t)) <= 0.015) count++;
        if (sockets[side](bones).some((s) => onTop(s.point) <= 0.015)) count++;
      }
      if (count < fewest.value) fewest = { value: count, time: t };
    }
    // No instant read is no limb seen bearing, not all four.
    if (fewest.value === Infinity) fewest = { value: 0, time: handsOn };

    const boxes: NonNullable<IMotionCaptureCase["boxes"]> = [];
    for (let i: number = 1; i <= 3 + 6; i++)
      boxes.push({
        centre: rung(i, 0),
        half: { x: 0.22, y: CLIMB_LADDER_RUNG, z: CLIMB_LADDER_RUNG },
        color: 0x9aa4b0,
      });
    out.push({
      name: `climb-ladder${suffix}`,
      times: FamilyCaseKit.times(performance, 0.4, [[handsOn, "handsOn"]]),
      performers: [FamilyCaseKit.figure(performance, who.man)],
      boxes,
      verdicts: [
        ...everydayVerdicts.standard(performance, "a", who.body),
        everydayVerdicts.within(
          "gripping hand on its rung",
          held.value,
          0.01,
          "mm",
        ),
        everydayVerdicts.within(
          `gripping fingers wrapped on the rung, stand-off beyond the finger's depth (${wrapped.where})`,
          wrapped.value,
          0,
          "mm",
        ),
        {
          name: "three limbs on the ladder at every frame",
          passed: fewest.value >= 3,
          detail: `${fewest.value} limbs at ${fewest.time.toFixed(2)} s`,
        },
      ],
    });
    // Release this body's performances before the next body is built.
    yield* out.splice(0);
  }
  yield* out;
}

/*
 * The record of `IClimbCasesFewest`'s site.
 */
type IClimbCasesFewest = { value: number; time: number };

/*
 * The record of `IClimbCasesHeld`'s site.
 */
type IClimbCasesHeld = { value: number; where: string };

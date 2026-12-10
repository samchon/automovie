import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGymnastics,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanTemplate,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAerial } from "../../airborne/AutoMovieMotionHumanAerial";
import { AutoMovieMotionHumanBody } from "../../body/AutoMovieMotionHumanBody";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { prepareHumanTouchEffectorPad } from "../../internal/touch-placement/prepareHumanTouchEffectorPad";
import { prepareHumanTouchEffectorPoint } from "../../internal/touch-placement/prepareHumanTouchEffectorPoint";
import { AutoMovieMotionHumanPerformance } from "../../perform/AutoMovieMotionHumanPerformance";
import { AutoMovieMotionHumanGymnastics } from "../../sport/AutoMovieMotionHumanGymnastics";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { MotionBodies } from "../internal/MotionBodies";
import type { humanPolygonMan } from "../internal/humanPolygonMan";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { TouchVerdicts } from "./TouchVerdicts";
import { everydayVerdicts } from "./internal/everydayVerdicts";

const TEMPLATE: IAutoMovieMotionHumanTemplate<IAutoMovieMotionHumanGymnastics.IParams> =
  AutoMovieMotionHumanGymnastics.handstand;

/*
 * Capture case of the handstand: `gymnastics-handstand`, kicked up from quiet
 * standing, held 2 s and stepped down.
 *
 * It reports foot slip at most 5 mm and no range-of-motion overshoot, the
 * issue's hand slip at most 5 mm from `handsDown` to `release`, and through the
 * hold: both palms within 10 mm of the floor, each shoulder over its hand
 * (horizontally within the hand's length of the wrist: a loaded wrist extends to
 * about 80 degrees, so the arms lean over the fingers, `IAutoMovieMotionHumanGymnastics`),
 * the hips above the shoulders and the ankles above the hips, and the centre of
 * mass within half a hand of the line between the hands (balanced over the hands).
 *
 * Capture cases of the standing saltos, `gymnastics-salto-front` and
 * `gymnastics-salto-back`: the gallery's gymnastics hall's tucked salto from
 * quiet standing (a 0.7 m apex, the 0.672 s countermovement push of Ferreira
 * et al. 2023, a 90 degree crouch), one somersault forward to a spot 1 m ahead
 * or back to one 0.7 m behind, then landed with the hall's 0.6 s recovery.
 * Each reports foot slip at most 5 mm and no range-of-motion overshoot, and
 * the hips' level travel from the entry to `touchdown` within 15 mm of the
 * spot's offset (the ball strikes' contact bound).
 * Parameter bodies: The bodies; `m-average` when absent.
 * Returns: The cases.
 */
export function* gymnasticsCases(
  bodies: readonly string[] = ["m-average"],
): Iterable<IMotionCaptureCase> {
  const out: IMotionCaptureCase[] = [];
  for (const id of bodies) {
    const name: string = `gymnastics-handstand${bodies.length === 1 ? "" : `-${id}`}`;
    const man: humanPolygonMan.IPolygonMan = MotionBodies.population(id);
    const body: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.create(
      man.body.skeleton,
      man.body.profile,
    );
    let performance: IAutoMovieMotionHumanPerformance.IView;

    // Process boundary: a case that throws is reported as that case's refusal, and the remaining cases still run.
    try {
      performance = new AutoMovieMotionHumanPerformance({
        seed: "gymnastics",
        performers: [
          {
            subject: "a",
            body,
            at: { x: 0, y: 0, z: 0 },
            yaw: 0,
            proficiency: { type: "level", level: "trained" as const },
          },
        ],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          name: "gymnastics",
          template: TEMPLATE,
          params: { hold: 2 },
        }).node,
      });
    } catch (error) {
      out.push(FamilyCaseKit.refused(name, error));
      continue;
    }
    const down: number = TouchVerdicts.event(performance, "a", "handsDown");
    const inverted: number = TouchVerdicts.event(performance, "a", "inverted");
    const release: number = TouchVerdicts.event(performance, "a", "release");
    const palm = { surface: "palm", shape: "flat" } as const;
    const bonesOf: ReturnType<typeof performance.bones> =
      performance.bones("a");
    const palmPoints: Record<
      AutoMovieHumanSide,
      ReturnType<typeof prepareHumanTouchEffectorPoint>
    > = {
      left: prepareHumanTouchEffectorPoint(body, "left", palm),
      right: prepareHumanTouchEffectorPoint(body, "right", palm),
    };
    const hands: Record<AutoMovieHumanSide, number> = {
      left: AutoMovieEngineBoneIndex.leftHand,
      right: AutoMovieEngineBoneIndex.rightHand,
    };
    const shouldersAt: Record<AutoMovieHumanSide, number> = {
      left: AutoMovieEngineBoneIndex.leftUpperArm,
      right: AutoMovieEngineBoneIndex.rightUpperArm,
    };
    function palmAt(t: number, side: AutoMovieHumanSide): IAutoMovieVector3 {
      return palmPoints[side](bonesOf(t));
    }
    const hold: number[] = [];
    for (let t: number = inverted; t <= release + 1e-9; t += 1 / 24)
      hold.push(t);
    const contact: number[] = [];
    for (let t: number = down; t <= release + 1e-9; t += 1 / 24)
      contact.push(t);
    const verdicts: IMotionCaptureCase.IVerdict[] = [
      ...everydayVerdicts.standard(performance, "a", body),
    ];
    const model = AutoMovieEngineKinematics.resolveAutoMovieCenterOfMass(
      body.skeleton,
      body.profile,
    );
    const massAt: ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace
    > = AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(
      model,
    );
    for (const side of ["left", "right"] as const) {
      const first: IAutoMovieVector3 = palmAt(down, side);
      const pad: number = prepareHumanTouchEffectorPad(body, side)(palm);
      verdicts.push(
        TouchVerdicts.within(
          `${side} hand slip`,
          (t: number): number =>
            AutoMovieEngineVector3.length(
              AutoMovieEngineVector3.subtract(palmAt(t, side), first),
            ),
          contact,
          0.005,
        ),
        TouchVerdicts.within(
          `${side} palm on the floor`,
          (t: number): number => Math.abs(palmAt(t, side).y - pad),
          hold,
          0.01,
        ),
        TouchVerdicts.within(
          `${side} shoulder over its hand`,
          (t: number): number => {
            const bones = bonesOf(t);
            const w: IAutoMovieVector3 = bones[hands[side]]!.worldPosition;
            const s: IAutoMovieVector3 =
              bones[shouldersAt[side]]!.worldPosition;
            return Math.hypot(w.x - s.x, w.z - s.z);
          },
          hold,
          body.measure.hand,
        ),
      );
    }
    const mid: number = (inverted + release) / 2;
    const bones = bonesOf(mid);
    const shoulders: number =
      (bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition.y +
        bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition.y) /
      2;
    const hips: number = bones[AutoMovieEngineBoneIndex.hips]!.worldPosition.y;
    const ankles: number = Math.min(
      bones[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition.y,
      bones[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition.y,
    );
    verdicts.push(
      {
        name: "hips above the shoulders",
        passed: hips > shoulders,
        detail: `${((hips - shoulders) * 1000).toFixed(1)} mm`,
      },
      {
        name: "ankles above the hips",
        passed: ankles > hips,
        detail: `${((ankles - hips) * 1000).toFixed(1)} mm`,
      },
      TouchVerdicts.within(
        "centre of mass over the hands",
        (t: number): number => {
          const com: IAutoMovieVector3 = massAt(bonesOf(t));
          const a: IAutoMovieVector3 = { ...palmAt(t, "left"), y: 0 };
          const b: IAutoMovieVector3 = { ...palmAt(t, "right"), y: 0 };
          const floor: IAutoMovieVector3 = { ...com, y: 0 };
          return AutoMovieEngineMath.closestPointsBetweenSegments(
            a,
            b,
            floor,
            floor,
          ).distance;
        },
        hold,
        body.measure.hand / 2,
      ),
    );
    out.push({
      name,
      times: TouchVerdicts.times(performance.end, 0.125, [
        [down, "handsDown"],
        [inverted, "inverted"],
        [release, "release"],
      ]),
      performers: [TouchVerdicts.figure(performance, "a", man)],
      verdicts,
    });
    for (const [way, turns, ahead] of [
      ["front", 1, 1],
      ["back", -1, -0.7],
    ] as const)
      out.push(
        saltoCase(
          `gymnastics-salto-${way}${bodies.length === 1 ? "" : `-${id}`}`,
          man,
          body,
          turns,
          ahead,
        ),
      );
    // Release this body's performances before the next body is built.
    yield* out.splice(0);
  }
  yield* out;
}

/*
 * A standing tucked salto to a spot on the heading, then its landing.
 * Parameter name: The case's name.
 * Parameter man: The figure.
 * Parameter body: Its motion body.
 * Parameter somersaults: The turns; positive forward.
 * Parameter ahead: The spot's distance along the heading, metres.
 * Returns: The case, or its refusal.
 */
function saltoCase(
  name: string,
  man: humanPolygonMan.IPolygonMan,
  body: IAutoMovieMotionHumanBody,
  somersaults: number,
  ahead: number,
): IMotionCaptureCase {
  const spot: IAutoMovieVector3 = { x: 0, y: 0, z: ahead };
  let performance: IAutoMovieMotionHumanPerformance.IView;
  // Process boundary: a case that throws is reported as that case's refusal, and the remaining cases still run.
  try {
    performance = new AutoMovieMotionHumanPerformance({
      seed: "gymnastics",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" as const },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({
          name: "salto",
          template: AutoMovieMotionHumanAerial.salto,
          params: {
            apex: 0.7,
            push: 0.672,
            depth: 90,
            shape: "tuck",
            somersaults,
            to: {
              type: "world",
              transform: { position: spot, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            },
          },
        })
        .play({
          name: "land",
          template: AutoMovieMotionHumanAerial.land,
          params: { recover: 0.6 },
        }).node,
    });
  } catch (error) {
    return FamilyCaseKit.refused(name, error);
  }
  const takeoff: number = TouchVerdicts.event(performance, "a", "takeoff");
  const touchdown: number = TouchVerdicts.event(performance, "a", "touchdown");
  // The root lands over the spot as it stood over the floor beneath it at the
  // start, so the hips travel from their entry by the spot's offset.
  const hipsAt = (t: number): IAutoMovieVector3 =>
    performance.bones("a")(t)[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const entry: IAutoMovieVector3 = hipsAt(0);
  const landed: IAutoMovieVector3 = hipsAt(touchdown);
  const hips: IAutoMovieVector3 = {
    x: landed.x - entry.x,
    y: 0,
    z: landed.z - entry.z,
  };
  return {
    name,
    times: TouchVerdicts.times(performance.end, 0.0625, [
      [takeoff, "takeoff"],
      [touchdown, "touchdown"],
    ]),
    performers: [TouchVerdicts.figure(performance, "a", man)],
    verdicts: [
      ...everydayVerdicts.standard(performance, "a", body),
      everydayVerdicts.within(
        "hips carried to the spot at touchdown",
        Math.hypot(hips.x - spot.x, hips.z - spot.z),
        0.015,
        "mm",
      ),
    ],
  };
}

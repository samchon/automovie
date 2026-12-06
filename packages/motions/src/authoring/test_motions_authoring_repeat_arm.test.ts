import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineSweepRotation,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRepeat,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * `AutoMovieMotionHumanRepeat.of` strokes an arm on top of the hold beneath
 * it, as one reach-stage modifier, without claiming the arm.
 *
 * The base holds the standing body's right palm raised before the chest; the
 * stroke runs three cycles from 0.6 s to 2.2 s of 2.6 s.
 *
 * Scenarios:
 *
 * 1. A between stroke from the held place A to B 0.15 m to its right puts
 *    the palm on A blended toward B by the stroke's swing. Its keys match to
 *    the fit's hundredth of a millimetre and intermediate playback stays
 *    within film refinement. The hold is unchanged outside the window.
 * 2. Its events `w1` to `w3` sit at the turns as shares of 2.6 s, and its
 *    part claims no channel and reports two draws per cycle.
 * 3. A twist of 30 degrees about the palm's normal keeps the palm where the
 *    hold puts it and turns the hand about that normal by the swing.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the stroke over a hold, its events and claims, and the twist.
 * @evidence contracts/development/testing.md#behavioral-verification Composes acts of a held base and the repeat, and reads the posed palm.
 * @evidence contracts/development/testing.md#independent-expectations Derives the cycle lengths and amplitudes from the reported draws, then applies the minimum-jerk formula to the authored palm segment and twist.
 */
export async function test_motions_authoring_repeat_arm(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const rest: IAutoMovieMotionHumanPosture = motionActionContext(body, {})
    .entry.posture;
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const demand = body.poseResolution.prepareBones([
    "rightHand",
    "rightLowerArm",
  ]);
  const bones = (posture: IAutoMovieMotionHumanPosture) => demand.map(
    display(posture),
  );
  const surface = AutoMovieMotionHumanHandFrame.prepareOf(
    body,
    "right",
    "palm",
  );
  const palm = (posture: IAutoMovieMotionHumanPosture) => surface(
    bones(posture),
  );
  const resting = bones(rest);
  const loose: IAutoMovieMotionHumanPosture = {
    ...rest,
    limbs: {
      ...rest.limbs,
      rightArm: {
        point: AutoMovieEngineVector3.add(
          resting[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
          { x: 0.05, y: 0.3, z: 0.25 },
        ),
        bend: AutoMovieEngineVector3.add(
          resting[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition,
          { x: -0.1, y: 0, z: 0 },
        ),
      },
    },
  };
  // The hold's turn is the one the fit gives the raised hand, so it is met.
  const held: IAutoMovieMotionHumanPosture = {
    ...loose,
    limbs: {
      ...loose.limbs,
      rightArm: {
        ...loose.limbs.rightArm!,
        rotation: bones(loose)[AutoMovieEngineBoneIndex.rightHand]!.worldRotation,
      },
    },
  };
  const context = motionActionContext(
    body,
    {},
    { subject: "a", posture: held },
  );
  const A = palm(held);
  const B: IAutoMovieVector3 = AutoMovieEngineVector3.add(A.point, {
    x: -0.15,
    y: 0,
    z: 0,
  });
  // The held palm's own frame (+Y its normal, +Z its forward), so the goal's
  // turn is the one the hold already meets.
  const y: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(A.normal);
  const z: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      A.forward,
      AutoMovieEngineVector3.scale(y, AutoMovieEngineVector3.dot(A.forward, y)),
    ),
  );
  const x: IAutoMovieVector3 = AutoMovieEngineVector3.cross(y, z);
  const basis: number[] = [0, 0, 0, 1];
  AutoMovieEngineSweepRotation.fromBasis(
    [x.x, x.y, x.z, y.x, y.y, y.z, z.x, z.y, z.z],
    0,
    3,
    6,
    basis,
    0,
  );
  const facing = { x: basis[0]!, y: basis[1]!, z: basis[2]!, w: basis[3]! };
  const world = (position: IAutoMovieVector3): IAutoMovieMotionFrameTarget => ({
    type: "world",
    transform: { position, rotation: facing },
  });
  const phases: IAutoMovieMotionHumanPhases<
    "reach" | "wave" | "rest" | "start" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "reach", length: 0.6, fixed: true },
      { name: "wave", length: 1.6, fixed: true },
      { name: "rest", length: 0.4, fixed: true },
    ],
  });
  const base = AutoMovieMotionHumanBase.entered(context, { phases });
  function act(part: IAutoMovieMotionHumanPreparedPart) {
    const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [part],
    });
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    return (time: number) => read(time, [], undefined, held);
  }
  const segment = AutoMovieEngineVector3.prepareLerp(A.point, B);

  // 1. A between stroke over the hold.
  const between = AutoMovieMotionHumanRepeat.of(context, {
    phases,
    stroke: {
      type: "between",
      from: {
        effector: { type: "hand", side: "right" },
        target: world(A.point),
      },
      to: { effector: { type: "hand", side: "right" }, target: world(B) },
    },
    count: 3,
    start: "wave",
    end: "rest",
    events: "w",
  });
  const waved = act(between);
  function draw(key: string): number {
    return between.variations?.find((use) => use.key === key)?.value ?? NaN;
  }
  const periods: readonly number[] = [0, 1, 2].map((n): number =>
    draw(`repeat.period.${n}`),
  );
  const total: number = periods.reduce(
    (sum, period): number => sum + period,
    0,
  );
  const bounds: readonly number[] = [
    0.6,
    0.6 + (1.6 * periods[0]!) / total,
    0.6 + (1.6 * (periods[0]! + periods[1]!)) / total,
    2.2,
  ];
  const amplitudes: readonly number[] = [0, 1, 2].map((n): number =>
    1 - Math.abs(draw(`repeat.amplitude.${n}`) - 1),
  );
  const turns: readonly number[] = amplitudes.map(
    (_amplitude, n): number => (bounds[n]! + bounds[n + 1]!) / 2,
  );
  function swing(t: number): number {
    const cycle: number = bounds.findIndex((bound): boolean => t < bound) - 1;
    const phase: number =
      (t - bounds[cycle]!) / (bounds[cycle + 1]! - bounds[cycle]!);
    const u: number = 2 * Math.min(phase, 1 - phase);
    return amplitudes[cycle]! * u ** 3 * (10 - 15 * u + 6 * u * u);
  }
  TestValidator.predicate(
    "the palm follows the stroke from the held place",
    turns.every((t, n): boolean =>
      vclose(palm(waved(t)).point, segment(amplitudes[n]!), FIT),
    ) &&
      [0.7, 1.3, 1.9].every((t): boolean =>
        vclose(
          palm(waved(t)).point,
          segment(swing(t)),
          AutoMovieEngineFilmTolerance.REFINEMENT,
        ),
      ) &&
      [0.3, ...bounds, 2.4].every((t: number): boolean =>
        vclose(palm(waved(t)).point, A.point, FIT),
      ),
  );

  // 2. Events, claims and draws.
  TestValidator.predicate(
    "the events sit at the turns and the part claims nothing",
    between.events.length === 3 &&
      between.events.every(
        (e, n: number) =>
          e.name === `w${n + 1}` && Math.abs(e.time - turns[n]!) < 1e-12,
      ) &&
      between.tracks.some((track) => track.type === "limb" && track.limb === "rightArm") &&
      between.claims.length === 0 &&
      (between.variations ?? []).length === 6,
  );

  // 3. A twist about the palm's normal.
  const twisted = act(
    AutoMovieMotionHumanRepeat.of(context, {
      phases,
      stroke: {
        type: "twist",
        effector: { type: "hand", side: "right" },
        angle: 30,
      },
      count: 3,
      start: "wave",
      end: "rest",
    }),
  );
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(A.normal);
  const turnAboutNormal = AutoMovieEngineQuaternion.prepareAxisAngle(normal);
  TestValidator.predicate(
    "a twist keeps the palm and turns the hand about its normal",
    turns.every((t: number, n: number): boolean => {
      const posed = bones(twisted(t));
      const turn = turnAboutNormal(30 * amplitudes[n]!);
      const want = AutoMovieEngineQuaternion.multiply(
        turn,
        bones(held)[AutoMovieEngineBoneIndex.rightHand]!.worldRotation,
      );
      const got = posed[AutoMovieEngineBoneIndex.rightHand]!.worldRotation;
      return (
        vclose(surface(posed).point, A.point, FIT) &&
        Math.abs(
          got.x * want.x + got.y * want.y + got.z * want.z + got.w * want.w,
        ) >
          1 - 1e-9
      );
    }),
  );
}

/**
 * How closely the arm's fit puts the palm on a goal it can meet, metres: a
 * hundredth of a millimetre.
 */
const FIT: number = 1e-5;

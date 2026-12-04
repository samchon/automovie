import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { nclose } from "../../../../test/src/support/numeric/nclose";
import { throwsError } from "../../../../test/src/features/internal/throwsError";
import { vclose } from "../../../../test/src/support/numeric/vclose";

/** The four components of a quaternion, in storage order. */
const COMPONENTS: readonly (keyof IAutoMovieQuaternion)[] = [
  "x",
  "y",
  "z",
  "w",
];

/**
 * Rigid-frame secants retain WORLD axes, quaternion sign equivalence and their
 * declared finite-interval limits.
 *
 * Scenarios:
 *
 * 1. A translated Z90 frame rotating about its local Y has WORLD omega -X.
 * 2. Either quaternion sign and reversed endpoints preserve the stated algebra.
 * 3. A rotating local point obeys v + omega cross r; backward h/h2 secants
 *    converge.
 * 4. Identity, tiny rotation/time and near-pi increments retain finite answers.
 * 5. Invalid time/components, ambiguous pi and overflowing arithmetic refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers world-frame translation and angular secants, quaternion signs, point motion and finite boundary or refusal cases.
 * @evidence contracts/development/testing.md#behavioral-verification Calls rigidTransformVelocity with analytic frame pairs, signed and reversed variants, tiny intervals and invalid rotations. It checks input ownership and uses a rotated lever for a world point.
 * @evidence contracts/development/testing.md#independent-expectations The explicit quaternion composition maps local +Y to world -X. Closed point derivatives give v plus omega crossed with the lever and the first-order secant error ratio. The half turn and subnormal fixtures pin distinct branch and arithmetic decisions.
 */
export function test_engine_math_rigid_transform_velocity(): void {
  const previous: Pick<IAutoMovieTransform, "translation" | "rotation"> =
    analyticFrame(0.35);
  const current: Pick<IAutoMovieTransform, "translation" | "rotation"> =
    analyticFrame(0.55);
  const saved: string = JSON.stringify([previous, current]);
  const rate: ReturnType<typeof AutoMovieEngineMath.rigidTransformVelocity> =
    AutoMovieEngineMath.rigidTransformVelocity(previous, current, 0.2);
  TestValidator.predicate(
    "WORLD translation secant",
    vclose(rate.linear, { x: 0.4, y: -0.2, z: 0.1 }, 1e-12),
  );
  TestValidator.predicate(
    "local Y becomes WORLD -X",
    vclose(rate.angular, { x: -1.25, y: 0, z: 0 }, 1e-12),
  );

  for (const oldSign of [-1, 1]) {
    for (const newSign of [-1, 1]) {
      const oldFrame: typeof previous = structuredClone(previous);
      const newFrame: typeof current = structuredClone(current);
      for (const axis of COMPONENTS) {
        oldFrame.rotation[axis] *= oldSign;
        newFrame.rotation[axis] *= newSign;
      }
      const signed: ReturnType<
        typeof AutoMovieEngineMath.rigidTransformVelocity
      > = AutoMovieEngineMath.rigidTransformVelocity(oldFrame, newFrame, 0.2);
      TestValidator.predicate(
        `independent signs ${oldSign}/${newSign}`,
        vclose(signed.angular, { x: -1.25, y: 0, z: 0 }, 1e-12),
      );
    }
  }
  const reversed: ReturnType<
    typeof AutoMovieEngineMath.rigidTransformVelocity
  > = AutoMovieEngineMath.rigidTransformVelocity(current, previous, 0.2);
  TestValidator.predicate(
    "positive interval with reversed endpoints reverses translation",
    vclose(reversed.linear, { x: -0.4, y: 0.2, z: -0.1 }, 1e-12),
  );
  TestValidator.predicate(
    "positive interval with reversed endpoints reverses WORLD omega",
    vclose(reversed.angular, { x: 1.25, y: 0, z: 0 }, 1e-12),
  );

  const time: number = 0.4;
  const angle: number = 2 * time;
  const rootBefore: typeof previous = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const rootNow: typeof previous = {
    translation: { x: 0.3 * time, y: 0, z: -0.1 * time },
    rotation: { x: 0, y: Math.sin(angle / 2), z: 0, w: Math.cos(angle / 2) },
  };
  const rotation: ReturnType<
    typeof AutoMovieEngineMath.rigidTransformVelocity
  > = AutoMovieEngineMath.rigidTransformVelocity(rootBefore, rootNow, time);
  const lever: IAutoMovieVector3 = {
    x: Math.cos(angle),
    y: 0,
    z: -Math.sin(angle),
  };
  const pointRate: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    rotation.linear,
    AutoMovieEngineVector3.cross(rotation.angular, lever),
  );
  const analytic: IAutoMovieVector3 = {
    x: 0.3 - 2 * Math.sin(angle),
    y: 0,
    z: -0.1 - 2 * Math.cos(angle),
  };
  TestValidator.predicate(
    "WORLD omega cross rotated lever",
    vclose(pointRate, analytic, 1e-12),
  );

  const errors: number[] = [];
  for (const h of [0.01, 0.005]) {
    const oldTime: number = time - h;
    const oldPoint: typeof previous = {
      translation: {
        x: 0.3 * oldTime + Math.cos(2 * oldTime),
        y: 0,
        z: -0.1 * oldTime - Math.sin(2 * oldTime),
      },
      rotation: { x: 0, y: Math.sin(oldTime), z: 0, w: Math.cos(oldTime) },
    };
    const newPoint: typeof previous = {
      translation: {
        x: 0.3 * time + Math.cos(2 * time),
        y: 0,
        z: -0.1 * time - Math.sin(2 * time),
      },
      rotation: rootNow.rotation,
    };
    const chord: ReturnType<typeof AutoMovieEngineMath.rigidTransformVelocity> =
      AutoMovieEngineMath.rigidTransformVelocity(oldPoint, newPoint, h);
    TestValidator.predicate(
      `constant WORLD angular rate at h=${h}`,
      vclose(chord.angular, { x: 0, y: 2, z: 0 }, 1e-12),
    );
    errors.push(
      Math.hypot(chord.linear.x - analytic.x, chord.linear.z - analytic.z),
    );
  }
  TestValidator.predicate(
    "one-sided point h/h2 secants converge at first order",
    errors[0]! > 0.019 &&
      errors[1]! > 0.009 &&
      nclose(errors[1]! / errors[0]!, 0.5, 0.001),
  );

  const identity: typeof previous = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const still: ReturnType<typeof AutoMovieEngineMath.rigidTransformVelocity> =
    AutoMovieEngineMath.rigidTransformVelocity(
      identity,
      identity,
      Number.MIN_VALUE,
    );
  TestValidator.predicate(
    "stationary subnormal interval",
    vclose(still.linear, { x: 0, y: 0, z: 0 }, 0) &&
      vclose(still.angular, { x: 0, y: 0, z: 0 }, 0),
  );
  const tiny: typeof previous = {
    ...identity,
    rotation: { x: 0, y: 1e-320, z: 0, w: 1 },
  };
  TestValidator.predicate(
    "subnormal rotation remains observable",
    nclose(
      AutoMovieEngineMath.rigidTransformVelocity(identity, tiny, 1e-320).angular
        .y,
      2,
      0.001,
    ),
  );
  const nearPi: typeof previous = {
    ...identity,
    rotation: { x: 1, y: 0, z: 0, w: 1e-12 },
  };
  TestValidator.predicate(
    "strictly smaller than pi has a branch",
    nclose(
      AutoMovieEngineMath.rigidTransformVelocity(identity, nearPi, 1).angular.x,
      Math.PI - 2e-12,
      1e-14,
    ),
  );

  for (const seconds of [0, -1])
    TestValidator.predicate(
      `invalid interval ${seconds}`,
      throwsError(
        (): unknown =>
          AutoMovieEngineMath.rigidTransformVelocity(
            previous,
            current,
            seconds,
          ),
        "positive seconds",
      ),
    );
  for (const sign of [-1, 1]) {
    const halfTurn: typeof previous = {
      ...identity,
      rotation: { x: sign, y: 0, z: 0, w: 0 },
    };
    TestValidator.predicate(
      `exact pi ambiguity ${sign}`,
      throwsError(
        (): unknown =>
          AutoMovieEngineMath.rigidTransformVelocity(identity, halfTurn, 1),
        "half-turn",
      ),
    );
  }
  for (const quaternion of [
    { x: 0, y: 0, z: 0, w: 0 },
    { x: 0, y: 0, z: 0, w: 2 },
  ])
    TestValidator.predicate(
      "invalid rotation refuses",
      throwsError((): unknown =>
        AutoMovieEngineMath.rigidTransformVelocity(
          identity,
          { ...identity, rotation: quaternion },
          1,
        ),
      ),
    );
  TestValidator.predicate(
    "overflowing velocity refuses",
    throwsError(
      (): unknown =>
        AutoMovieEngineMath.rigidTransformVelocity(
          previous,
          current,
          Number.MIN_VALUE,
        ),
      "representable",
    ),
  );
  TestValidator.predicate(
    "overflowing displacement refuses",
    throwsError(
      (): unknown =>
        AutoMovieEngineMath.rigidTransformVelocity(
          { ...identity, translation: { x: -Number.MAX_VALUE, y: 0, z: 0 } },
          { ...identity, translation: { x: Number.MAX_VALUE, y: 0, z: 0 } },
          1,
        ),
      "representable",
    ),
  );
  TestValidator.equals(
    "all calls preserve input frames",
    JSON.stringify([previous, current]),
    saved,
  );
  rate.linear.x = 100;
  rate.angular.x = 100;
  TestValidator.equals(
    "returned vectors do not alias frame components",
    JSON.stringify([previous, current]),
    saved,
  );
}

/**
 * Closed Z90 times local Y(1.25t), independent of Engine quaternion helpers.
 *
 * The explicit Hamilton product is (-s sin(a/2),s sin(a/2),s cos(a/2),s
 * cos(a/2)) for s=sqrt(.5), giving WORLD axis -X and slope 1.25 rad/s without
 * the tested quaternion helpers. This private fixture supplies only the smooth
 * endpoint branch; the exported unit owns all assertions, sign choices,
 * reversal and failure cases.
 */
function analyticFrame(
  time: number,
): Pick<IAutoMovieTransform, "translation" | "rotation"> {
  const sine: number = Math.sin((1.25 * time) / 2) * Math.SQRT1_2;
  const cosine: number = Math.cos((1.25 * time) / 2) * Math.SQRT1_2;
  return {
    translation: { x: 1 + 0.4 * time, y: -2 - 0.2 * time, z: 0.5 + 0.1 * time },
    rotation: { x: -sine, y: sine, z: cosine, w: cosine },
  };
}

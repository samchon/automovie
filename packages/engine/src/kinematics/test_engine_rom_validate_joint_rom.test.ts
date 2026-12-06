import {
  AutoMovieEngineKinematics,
  AutoMovieEngineText,
  AutoMovieEngineViolationCollector,
} from "@automovie/engine";
import type {
  IAutoMovieConstraintViolation,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/** The swing metric is a trigonometric closed form, to rounding. */
const SWING: number = 1e-9;

/** Overshoots are differences of whole degrees. */
const EXACT: number = 0;

/** Flexion 0..150, twist -30..30 and an immobile abduction. */
const ELBOW: IAutoMovieJointConstraint = {
  flexion: { min: 0, max: 150 },
  abduction: null,
  twist: { min: -30, max: 30 },
};

/**
 * `prepareValidateJointRom` files a violation for each axis outside its interval, with
 * the degrees past the nearest bound as the overshoot.
 *
 * Scenarios:
 *
 * 1. Flexion 90 inside 0..150, and null axes, file nothing.
 * 2. Flexion 175 files one fault at `$input.flexion`, overshoot 175 - 150 = 25.
 * 3. Flexion -10 files one fault, overshoot 0 - (-10) = 10.
 * 4. An immobile axis (null interval) at 20 files one fault, overshoot 20; at 0 it
 *    files nothing.
 * 5. A zero outside the interval 10..90 is a fault.
 * 6. Flexion 999 and twist 999 file exactly the flexion and twist paths.
 * 7. A 100 degree swing cap on wide axes: a 90/90 corner has swing 120 and files
 *    one `swing` fault, overshoot 20; 30/30, a lone abduction 50 and a lone
 *    flexion 50 file nothing; a lone flexion 150 files one fault whether the
 *    other axis is null or an explicit 0.
 * 8. The default shoulder read without its swing-twist gate at flexion 999 and
 *    twist 999 files exactly the flexion, swing and twist paths; with the
 *    table's gate, a hanging arm turned 170 degrees (past the 135 allowed from
 *    rest) files exactly a twist fault.
 * 9. The gated shoulder accepts the same sub-microdegree edge as clamping. A turn
 *    beyond that numerical boundary still files a twist fault.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names admitted flexion, high and low excess, immobility, excluded zero, multiple faults and both cone policies.
 * @evidence contracts/development/testing.md#behavioral-verification Calls Kinematics.prepareValidateJointRom on authored elbow and shoulder poses and compares produced paths, collection length and numeric overshoot.
 * @evidence contracts/development/testing.md#independent-expectations Subtracting the interval limits gives flexion excesses 25 and 10, and a 20-degree move on an immobile axis has excess 20. Orthogonal 90-degree rotations compose to 120, exceeding the cap by 20. The 170-degree gated shoulder twist exceeds its rest allowance.
 */
export function test_engine_rom_validate_joint_rom(): void {
  const elbowFaults = prepareFaults("leftLowerArm", ELBOW);
  TestValidator.equals(
    "inside the interval",
    [elbowFaults(pose({ flexion: 90 })), elbowFaults(pose({}))].map(
      (items: IAutoMovieConstraintViolation[]): number => items.length,
    ),
    [0, 0],
  );
  const over: IAutoMovieConstraintViolation[] = elbowFaults(
    pose({ flexion: 175 }),
  );
  TestValidator.predicate(
    "past the maximum",
    over.length === 1 &&
      over[0]!.path === "$input.flexion" &&
      nclose(over[0]!.overshoot!, 25, EXACT),
  );
  const under: IAutoMovieConstraintViolation[] = elbowFaults(
    pose({ flexion: -10 }),
  );
  TestValidator.predicate(
    "below the minimum",
    under.length === 1 && nclose(under[0]!.overshoot!, 10, EXACT),
  );
  const immobile: IAutoMovieConstraintViolation[] = elbowFaults(
    pose({ abduction: 20 }),
  );
  TestValidator.predicate(
    "an immobile axis",
    immobile.length === 1 &&
      immobile[0]!.path === "$input.abduction" &&
      nclose(immobile[0]!.overshoot!, 20, EXACT) &&
      elbowFaults(pose({ abduction: 0 })).length === 0,
  );
  const excluded: IAutoMovieConstraintViolation[] = prepareFaults("leftLowerArm", {
    ...ELBOW,
    flexion: { min: 10, max: 90 },
  })(pose({ flexion: 0 }));
  TestValidator.predicate(
    "a zero outside the interval",
    excluded.length === 1 &&
      excluded[0]!.kind === "rom" &&
      excluded[0]!.path === "$input.flexion",
  );
  TestValidator.equals(
    "two bad axes",
    elbowFaults(pose({ flexion: 999, twist: 999 }))
      .map((item: IAutoMovieConstraintViolation): string => item.path)
      .sort(AutoMovieEngineText.compareCodeUnits),
    ["$input.flexion", "$input.twist"],
  );
  const cone: IAutoMovieJointConstraint = {
    flexion: { min: -180, max: 180 },
    abduction: { min: -180, max: 180 },
    twist: null,
    swingDeg: 100,
  };
  const coneFaults = prepareFaults("leftLowerArm", cone);
  const corner: IAutoMovieConstraintViolation[] = coneFaults(
    pose({ flexion: 90, abduction: 90 }),
  );
  TestValidator.predicate(
    "a corner past the cap",
    corner.length === 1 &&
      corner[0]!.path === "$input.swing" &&
      nclose(corner[0]!.overshoot!, 20, SWING),
  );
  TestValidator.equals(
    "inside the cap",
    [
      coneFaults(pose({ flexion: 30, abduction: 30 })),
      coneFaults(pose({ abduction: 50 })),
      coneFaults(pose({ flexion: 50 })),
    ].map((items: IAutoMovieConstraintViolation[]): number => items.length),
    [0, 0, 0],
  );
  const resting: IAutoMovieConstraintViolation[] = coneFaults(
    pose({ flexion: 150 }),
  );
  const zero: IAutoMovieConstraintViolation[] = coneFaults(
    pose({ flexion: 150, abduction: 0 }),
  );
  TestValidator.predicate(
    "a resting axis reads as zero",
    resting.length === 1 &&
      zero.length === 1 &&
      resting[0]!.path === zero[0]!.path &&
      nclose(resting[0]!.overshoot!, zero[0]!.overshoot!, EXACT),
  );
  const shoulder: IAutoMovieJointConstraint =
    AutoMovieEngineKinematics.getConstraint("leftUpperArm", null)!;
  const shoulderFaults = prepareFaults("leftUpperArm", shoulder);
  const boxFaults = prepareFaults("leftUpperArm", {
    ...shoulder,
    swingTwist: null,
  });
  function upper(
    axes: Partial<Pick<IAutoMovieJointPose, "flexion" | "abduction" | "twist">>,
  ): IAutoMovieJointPose {
    return { ...pose(axes), bone: "leftUpperArm" };
  }
  TestValidator.equals(
    "each bad axis and the swing file their own",
    boxFaults(upper({ flexion: 999, twist: 999 }))
      .map((item: IAutoMovieConstraintViolation): string => item.path)
      .sort(AutoMovieEngineText.compareCodeUnits),
    ["$input.flexion", "$input.swing", "$input.twist"],
  );
  TestValidator.equals(
    "a hanging arm turned 170 degrees",
    shoulderFaults(upper({ flexion: 0, abduction: 0, twist: 170 })).map(
      (item: IAutoMovieConstraintViolation): string => item.path,
    ),
    ["$input.twist"],
  );
  TestValidator.equals(
    "the clamp's rounding boundary is also admitted by validation",
    shoulderFaults(upper({ flexion: 0, abduction: 0, twist: 135 + 5e-7 })),
    [],
  );
  TestValidator.equals(
    "a turn beyond the rounding boundary is refused",
    shoulderFaults(upper({ flexion: 0, abduction: 0, twist: 135 + 5e-6 })).map(
      (item: IAutoMovieConstraintViolation): string => item.path,
    ),
    ["$input.twist"],
  );
}

/** A joint pose with null for each omitted axis. */
function pose(
  axes: Partial<Pick<IAutoMovieJointPose, "flexion" | "abduction" | "twist">>,
): IAutoMovieJointPose {
  return {
    bone: "leftLowerArm",
    flexion: axes.flexion ?? null,
    abduction: axes.abduction ?? null,
    twist: axes.twist ?? null,
  };
}

/** Prepare the violation reader for one bone and constraint. */
function prepareFaults(
  bone: IAutoMovieJointPose["bone"],
  constraint: IAutoMovieJointConstraint,
): (joint: IAutoMovieJointPose) => IAutoMovieConstraintViolation[] {
  const validate = AutoMovieEngineKinematics.prepareValidateJointRom(
    bone,
    constraint,
  );
  return (joint: IAutoMovieJointPose): IAutoMovieConstraintViolation[] => {
    const collector: AutoMovieEngineViolationCollector =
      new AutoMovieEngineViolationCollector();
    validate(joint, "$input", collector);
    return collector.items;
  };
}

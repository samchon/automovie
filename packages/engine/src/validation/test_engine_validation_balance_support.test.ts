import { AutoMovieEngineSupportValidation } from "@automovie/engine";
import {
  IAutoMovieBalanceSupportWindow,
  IAutoMovieConstraintViolation,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMoviePose,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
  IAutoMovieValidation,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { assertBalanceSupportInputRefusals } from "../../../../tooling/test-runner/src/support/engine/assertBalanceSupportInputRefusals";
import { makeMotion } from "../../../../tooling/test-runner/src/support/engine/makeMotion";
import { hasViolation } from "../../../../tooling/test-runner/src/support/archetypes/hasViolation";
import { namedFacts } from "../../../../tooling/test-runner/src/support/archetypes/namedFacts";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { validationHasNoWarnings } from "../../../../tooling/test-runner/src/support/archetypes/validationHasNoWarnings";
import { validationHasWarning } from "../../../../tooling/test-runner/src/support/archetypes/validationHasWarning";
import { violationCount } from "../../../../tooling/test-runner/src/support/archetypes/violationCount";

/**
 * `validateBalanceSupport` pins the balance heuristic: callers declare a
 * support window, the validator projects the center of mass and support
 * contacts to XZ, then warns when COM falls outside the support hull margin.
 * With an explicit `centerBone` the COM is that single bone; omitted, it is the
 * segment-mass-weighted whole-body COM (#1184).
 *
 * Scenarios:
 *
 * 1. A single-bone (`spine`) COM beyond a two-foot support segment reports a
 *    physics violation on
 *    `$input.supports[i].samples[j].centerOfMass.supportDistance`.
 * 2. Widening the margin leaves the same segment case successful; the marker
 *    suppresses warnings.
 * 3. One-foot support and the whole-body COM pass when the COM is on the support
 *    point or segment.
 * 4. A convex four-point foot/toe hull leaves interior and edge cases successful
 *    and warns for an outside COM.
 * 5. The mass-weighted whole-body COM (#1184) warns on a forward-leaning trunk
 *    that a single-hips proxy misses: the pelvis stays over the feet while the
 *    weighted joint-position estimate has pitched past them.
 * 6. Invalid support annotations and invalid sample rates report deterministic
 *    non-physics failures before sampling.
 * 7. Each reversed or empty support interval reports its own temporal violation
 *    before the shared grid reads it.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers foot support margins, mass-weighted balance, intent suppression and refusal of invalid windows or settings.
 * @evidence contracts/development/testing.md#behavioral-verification Calls validateBalanceSupport on stock pose and support fixtures that vary the support hull, requested centre, limit and temporal input.
 * @evidence contracts/development/testing.md#independent-expectations Projected line and polygon fixtures expose known interior, edge and outside positions. The leaned trunk moves the weighted centre past the feet while the pelvis stays within the segment. Invalid temporal windows retain their own paths.
 */
export function test_engine_validation_balance_support(): void {
  const outsideLine: IAutoMovieSkeleton = skeleton(0.5, 0);
  const rejected: IAutoMovieValidation =
    AutoMovieEngineSupportValidation.validateBalanceSupport({
      motion: motion(outsideLine),
      skeleton: outsideLine,
      supports: [
        {
          centerBone: "spine",
          supportBones: ["leftFoot", "rightFoot"],
          start: 0,
          end: 1,
          margin: 0.05,
        },
      ],
      sampleRate: 1,
    });
  TestValidator.predicate(
    "balance support warns but succeeds",
    validationHasWarning(
      "balance support rejection",
      rejected,
      "physics",
      "$input.supports[0].samples[0].centerOfMass.supportDistance",
    ),
  );
  const first: IAutoMovieConstraintViolation | undefined | null =
    rejected.success === true
      ? (rejected.warnings ?? []).find(
          (v: IAutoMovieConstraintViolation): boolean =>
            v.path.includes("samples[0]"),
        )
      : null;
  TestValidator.equals(
    "balance support overshoot",
    namedFacts([
      ["firstKindPhysics", (): boolean => first?.kind === "physics"],
      [
        "ncloseFirstOvershoot",
        (): boolean =>
          first?.kind === "physics" && nclose(first.overshoot ?? -1, 0.25),
      ],
    ]),
    { firstKindPhysics: true, ncloseFirstOvershoot: true },
  );

  // physicsIntent (wire-fu / a deliberately off-balance pose) suppresses it.
  const acknowledged: IAutoMovieValidation =
    AutoMovieEngineSupportValidation.validateBalanceSupport({
      motion: motion(outsideLine),
      skeleton: outsideLine,
      supports: [
        {
          centerBone: "spine",
          supportBones: ["leftFoot", "rightFoot"],
          start: 0,
          end: 1,
          margin: 0.05,
        },
      ],
      sampleRate: 1,
      physicsIntent: "wire-fu",
    });
  TestValidator.predicate(
    "acknowledged imbalance is clean",
    validationHasNoWarnings("acknowledged imbalance", acknowledged),
  );

  TestValidator.equals(
    "margin accepts line support",
    AutoMovieEngineSupportValidation.validateBalanceSupport({
      motion: motion(outsideLine),
      skeleton: outsideLine,
      supports: [
        {
          centerBone: "spine",
          supportBones: ["leftFoot", "rightFoot"],
          start: 0,
          end: 1,
          margin: 0.3,
        },
      ],
      sampleRate: 1,
    }).success,
    true,
  );

  const oneFoot: IAutoMovieSkeleton = skeleton(-0.2, 0);
  TestValidator.equals(
    "one-foot support succeeds",
    AutoMovieEngineSupportValidation.validateBalanceSupport({
      motion: motion(oneFoot),
      skeleton: oneFoot,
      supports: [
        {
          centerBone: "spine",
          supportBones: ["leftFoot"],
          start: 0,
          end: 1,
          margin: 0,
        },
      ],
      sampleRate: 1,
    }).success,
    true,
  );

  const defaultCenter: IAutoMovieSkeleton = skeleton(0, 0);
  TestValidator.equals(
    "whole-body COM over an upright rig stays within the foot segment",
    AutoMovieEngineSupportValidation.validateBalanceSupport({
      motion: motion(defaultCenter),
      skeleton: defaultCenter,
      supports: [{ supportBones: ["leftFoot", "rightFoot"], start: 0, end: 1 }],
    }).success,
    true,
  );

  // #1184: a forward-leaning trunk pitches the whole-body COM past the feet,
  // which the mass-weighted default catches but a single-hips proxy misses:
  // the pelvis stays over the feet while the heavy trunk has tipped forward.
  const leaningTrunk: IAutoMovieSkeleton = {
    id: "leaning",
    bones: [
      { bone: "hips", parent: null, rest: restAt(0, 1, 0), constraint: null },
      {
        bone: "chest",
        parent: "hips",
        rest: restAt(0, 0.5, 1),
        constraint: null,
      },
      {
        bone: "leftFoot",
        parent: "hips",
        rest: restAt(-0.2, -1, 0),
        constraint: null,
      },
      {
        bone: "rightFoot",
        parent: "hips",
        rest: restAt(0.2, -1, 0),
        constraint: null,
      },
    ],
  };
  const leanDefault: IAutoMovieValidation =
    AutoMovieEngineSupportValidation.validateBalanceSupport({
      motion: motion(leaningTrunk),
      skeleton: leaningTrunk,
      supports: [
        {
          supportBones: ["leftFoot", "rightFoot"],
          start: 0,
          end: 1,
          margin: 0.05,
        },
      ],
      sampleRate: 1,
    });
  TestValidator.predicate(
    "mass-weighted COM warns on a forward-leaning trunk",
    validationHasWarning(
      "mass-weighted balance support",
      leanDefault,
      "physics",
      "$input.supports[0].samples[0].centerOfMass.supportDistance",
    ),
  );
  const leanHips: IAutoMovieValidation =
    AutoMovieEngineSupportValidation.validateBalanceSupport({
      motion: motion(leaningTrunk),
      skeleton: leaningTrunk,
      supports: [
        {
          centerBone: "hips",
          supportBones: ["leftFoot", "rightFoot"],
          start: 0,
          end: 1,
          margin: 0.05,
        },
      ],
      sampleRate: 1,
    });
  TestValidator.predicate(
    "the single-hips proxy misses the same lean (pelvis stays over the feet)",
    validationHasNoWarnings("single-hips balance proxy", leanHips),
  );

  const insidePolygon: IAutoMovieSkeleton = skeleton(0, 0.2);
  TestValidator.equals(
    "polygon support succeeds",
    AutoMovieEngineSupportValidation.validateBalanceSupport({
      motion: motion(insidePolygon),
      skeleton: insidePolygon,
      supports: [
        {
          centerBone: "spine",
          supportBones: ["leftFoot", "rightFoot", "rightToes", "leftToes"],
          start: 0,
          end: 1,
          margin: 0,
        },
      ],
      sampleRate: 1,
    }).success,
    true,
  );

  const edgePolygon: IAutoMovieSkeleton = skeleton(0, 0);
  TestValidator.equals(
    "polygon edge support succeeds",
    AutoMovieEngineSupportValidation.validateBalanceSupport({
      motion: motion(edgePolygon),
      skeleton: edgePolygon,
      supports: [
        {
          centerBone: "spine",
          supportBones: ["leftFoot", "rightFoot", "rightToes", "leftToes"],
          start: 0,
          end: 1,
          margin: 0,
        },
      ],
      sampleRate: 1,
    }).success,
    true,
  );

  TestValidator.equals(
    "fractional sample window succeeds",
    AutoMovieEngineSupportValidation.validateBalanceSupport({
      motion: motion(insidePolygon),
      skeleton: insidePolygon,
      supports: [
        {
          centerBone: "spine",
          supportBones: ["leftFoot", "rightFoot", "rightToes", "leftToes"],
          start: 0,
          end: 0.75,
          margin: 0,
        },
      ],
      sampleRate: 2,
    }).success,
    true,
  );

  const outsidePolygon: IAutoMovieSkeleton = skeleton(0.5, 0.2);
  const polygonRejected: IAutoMovieValidation =
    AutoMovieEngineSupportValidation.validateBalanceSupport({
      motion: motion(outsidePolygon),
      skeleton: outsidePolygon,
      supports: [
        {
          centerBone: "spine",
          supportBones: ["leftFoot", "rightFoot", "rightToes", "leftToes"],
          start: 0,
          end: 1,
          margin: 0.05,
        },
      ],
      sampleRate: 1,
      path: "$balance",
    });
  TestValidator.predicate(
    "polygon support warns but succeeds",
    validationHasWarning(
      "polygon balance support",
      polygonRejected,
      "physics",
      "$balance.supports[0].samples[0].centerOfMass.supportDistance",
    ),
  );

  assertBalanceSupportInputRefusals(defaultCenter, motion);

  const windows: readonly (readonly [number, number])[] = [
    [1, 0],
    [1, 1],
  ];
  const invalidWindows: IAutoMovieValidation =
    AutoMovieEngineSupportValidation.validateBalanceSupport({
      motion: motion(defaultCenter),
      skeleton: defaultCenter,
      supports: windows.map(
        ([start, end]): IAutoMovieBalanceSupportWindow => ({
          supportBones: ["leftFoot"],
          start,
          end,
        }),
      ),
      sampleRate: 2,
      path: "$clock",
    });
  TestValidator.predicate(
    "each empty or reversed support window has exactly its own temporal finding",
    violationCount(invalidWindows) === windows.length &&
      windows.every(
        (_window: readonly [number, number], index: number): boolean =>
          hasViolation(invalidWindows, "temporal", `$clock.supports[${index}]`),
      ),
  );
}

function restAt(x: number, y: number, z: number): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

function skeleton(centerX: number, centerZ: number): IAutoMovieSkeleton {
  return {
    id: `balance-${centerX}-${centerZ}`,
    bones: [
      { bone: "hips", parent: null, rest: restAt(0, 1, 0), constraint: null },
      {
        bone: "spine",
        parent: "hips",
        rest: restAt(centerX, 0.5, centerZ),
        constraint: null,
      },
      {
        bone: "leftFoot",
        parent: "hips",
        rest: restAt(-0.2, -1, 0),
        constraint: null,
      },
      {
        bone: "rightFoot",
        parent: "hips",
        rest: restAt(0.2, -1, 0),
        constraint: null,
      },
      {
        bone: "leftToes",
        parent: "leftFoot",
        rest: restAt(0, 0, 0.4),
        constraint: null,
      },
      {
        bone: "rightToes",
        parent: "rightFoot",
        rest: restAt(0, 0, 0.4),
        constraint: null,
      },
    ],
  };
}

function root(): IAutoMovieTransform {
  return {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

function pose(target: IAutoMovieSkeleton): IAutoMoviePose {
  return {
    skeleton: target.id,
    root: root(),
    joints: [],
  };
}

function key(target: IAutoMovieSkeleton, time: number): IAutoMovieKeyframe {
  return {
    time,
    pose: pose(target),
    expression: null,
    easing: "linear",
    bezier: null,
  };
}

function motion(target: IAutoMovieSkeleton): IAutoMovieMotion {
  return makeMotion([key(target, 0), key(target, 1)], 1);
}

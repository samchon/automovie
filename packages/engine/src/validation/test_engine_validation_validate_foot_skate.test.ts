import { AutoMovieEngineSupportValidation } from "@automovie/engine";
import type {
  IAutoMovieConstraintViolation,
  IAutoMovieFootContactWindow,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
  IAutoMovieValidation,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { makeMotion } from "../../../../tooling/test-runner/src/support/engine/makeMotion";
import { hasViolation } from "../../../../tooling/test-runner/src/support/archetypes/hasViolation";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { validationHasNoWarnings } from "../../../../tooling/test-runner/src/support/archetypes/validationHasNoWarnings";
import { validationHasWarning } from "../../../../tooling/test-runner/src/support/archetypes/validationHasWarning";
import { violationCount } from "../../../../tooling/test-runner/src/support/archetypes/violationCount";

/**
 * `validateFootSkate` advises where a foot declared planted moves faster than
 * its window allows.
 *
 * Fixture: the hips-and-left-leg rig; the root slides 0.2 m along x over 1 s
 * (0.2 m/s), sampled at 2 Hz; the left foot is planted over [0, 1].
 *
 * Scenarios:
 *
 * 1. At a 0.05 m/s limit the slide warns (physics) at
 *    `$input.contacts[0].samples[1].leftFoot.horizontalSpeed` with overshoot
 *    0.2 - 0.05 = 0.15, while succeeding; `physicsIntent` silences it.
 * 2. At a 0.25 m/s limit it succeeds.
 * 3. An undeclared bone `rightFoot` under path `$contactPlan` is a type finding at
 *    `$contactPlan.contacts[0].bone`.
 * 4. Each reversed or empty contact interval reports its own temporal violation
 *    before the shared grid reads it.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers planted-foot horizontal speed, advisory overshoot, intent, rate limits and independent invalid contact findings.
 * @evidence contracts/development/testing.md#behavioral-verification Calls validateFootSkate with authored root travel on a typed leg fixture and varies the contact window, bone and allowed speed.
 * @evidence contracts/development/testing.md#independent-expectations Linear travel of 0.2 metres over one second is 0.2 metres per second. It exceeds 0.05 by 0.15 and fits 0.25. The rig and interval literals define the absent bone and malformed-window paths.
 */
export function test_engine_validation_validate_foot_skate(): void {
  function at(x: number, y: number, z: number): IAutoMovieTransform {
    return {
      translation: { x, y, z },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    };
  }
  const skeleton: IAutoMovieSkeleton = {
    id: "skeleton-1",
    bones: [
      { bone: "hips", parent: null, rest: at(0, 1, 0), constraint: null },
      {
        bone: "leftUpperLeg",
        parent: "hips",
        rest: at(0.1, -0.5, 0),
        constraint: null,
      },
      {
        bone: "leftLowerLeg",
        parent: "leftUpperLeg",
        rest: at(0, -0.4, 0),
        constraint: null,
      },
      {
        bone: "leftFoot",
        parent: "leftLowerLeg",
        rest: at(0, -0.1, 0),
        constraint: null,
      },
    ],
  };
  function key(time: number, x: number): IAutoMovieKeyframe {
    return {
      time,
      pose: { skeleton: skeleton.id, root: at(x, 0, 0), joints: [] },
      expression: null,
      easing: "linear",
      bezier: null,
    };
  }
  const motion: IAutoMovieMotion = makeMotion(
    [key(0, 0), key(0.5, 0.1), key(1, 0.2)],
    1,
  );
  function skate(limit: number, physicsIntent?: string): IAutoMovieValidation {
    return AutoMovieEngineSupportValidation.validateFootSkate({
      motion,
      skeleton,
      contacts: [
        { bone: "leftFoot", start: 0, end: 1, maxHorizontalSpeed: limit },
      ],
      sampleRate: 2,
      ...(physicsIntent === undefined ? {} : { physicsIntent }),
    });
  }

  // 1.
  const slid: IAutoMovieValidation = skate(0.05);
  TestValidator.predicate(
    "slide warns",
    validationHasWarning(
      "slide",
      slid,
      "physics",
      "$input.contacts[0].samples[1].leftFoot.horizontalSpeed",
    ),
  );
  const first: IAutoMovieConstraintViolation | undefined =
    slid.success === true
      ? (slid.warnings ?? []).find(
          (v: IAutoMovieConstraintViolation): boolean =>
            v.path.includes("samples[1]"),
        )
      : undefined;
  TestValidator.predicate(
    "overshoot 0.15",
    first !== undefined &&
      first.kind === "physics" &&
      nclose(first.overshoot ?? -1, 0.15),
  );
  TestValidator.predicate(
    "intent",
    validationHasNoWarnings("intent", skate(0.05, "moonwalk")),
  );

  // 2.
  TestValidator.equals("generous limit", skate(0.25).success, true);

  // 3.
  TestValidator.predicate(
    "undeclared bone",
    hasViolation(
      AutoMovieEngineSupportValidation.validateFootSkate({
        motion,
        skeleton,
        contacts: [
          { bone: "rightFoot", start: 0, end: 1, maxHorizontalSpeed: 0.05 },
        ],
        sampleRate: 2,
        path: "$contactPlan",
      }),
      "type",
      "$contactPlan.contacts[0].bone",
    ),
  );
  for (const rate of [Infinity, -Infinity]) {
    const invalid: IAutoMovieValidation =
      AutoMovieEngineSupportValidation.validateFootSkate({
        motion,
        skeleton,
        contacts: [{ bone: "leftFoot", start: 0, end: 1 }],
        sampleRate: rate,
        path: "$rate",
      });
    TestValidator.predicate(
      "unbounded or negative sampling is a range finding at the owner's path",
      hasViolation(invalid, "range", "$rate.sampleRate"),
    );
  }
  const windows: readonly (readonly [number, number])[] = [
    [1, 0],
    [1, 1],
  ];
  const invalidWindows: IAutoMovieValidation =
    AutoMovieEngineSupportValidation.validateFootSkate({
      motion,
      skeleton,
      contacts: windows.map(
        ([start, end]): IAutoMovieFootContactWindow => ({
          bone: "leftFoot",
          start,
          end,
        }),
      ),
      sampleRate: 2,
      path: "$clock",
    });
  TestValidator.predicate(
    "each empty or reversed contact window has exactly its own temporal finding",
    violationCount(invalidWindows) === windows.length &&
      windows.every(
        (_window: readonly [number, number], index: number): boolean =>
          hasViolation(invalidWindows, "temporal", `$clock.contacts[${index}]`),
      ),
  );
}

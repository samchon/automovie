import {
  AutoMovieEngineCoupling,
  AutoMovieEngineSequence,
} from "@automovie/engine";
import type {
  IAutoMovieClip,
  IAutoMovieCompileAttach,
  IAutoMovieTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { createSkeleton } from "../../../../tooling/test-runner/src/support/archetypes/createSkeleton";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";

/**
 * Allow 40 rounded terms at world coordinates within 4 m through FK,
 * composition and interpolation.
 */
const OFFSET_ROUNDING: number = 160 * Number.EPSILON;

/**
 * A child offset composes in the parent's posed bone before world placement.
 *
 * Scenarios:
 *
 * 1. Yawing the parent +90° takes local +X to world −Z, and the authored X quarter
 *    turn composes before the Y quarter turn. Both clip ends agree.
 * 2. A ridden parent's current frame replaces the staged frame at each key.
 * 3. A key count without an exact integer representation refuses before any reader
 *    is called.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios state expected axes and quarter-turn order, a time-varying ridden transform and the refused unrepresentable key count.
 * @evidence contracts/development/testing.md#behavioral-verification The test compiles a real attachment clip, samples translation and rotation at its interval ends and samples a ridden parent twice. It also observes that a refused key count invokes no reader.
 * @evidence contracts/development/testing.md#independent-expectations A positive Y quarter turn maps local +X to world -Z, and multiplying the authored X and Y turns in that order fixes the orientation. The ridden fixture supplies known different parent frames at 0.5 and 1.5 seconds, so using a held parent fails.
 */
export function test_engine_film_attachment_local_offset(): void {
  const parent: IAutoMovieTransform = {
    translation: { x: 3, y: 0, z: 0 },
    rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const input: IAutoMovieCompileAttach.IProps = {
    child: "lantern",
    bone: "hips",
    offset: {
      position: { x: 1, y: 0, z: 0 },
      rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
    },
    parentTransform: parent,
    parentSkeleton: createSkeleton(),
    start: 0.5,
    duration: 1,
    fps: 1,
    shotDuration: 2,
  };
  const clip: IAutoMovieClip = AutoMovieEngineCoupling.compileAttach(input);
  function matches(
    values: readonly number[],
    expected: readonly number[],
  ): boolean {
    return (
      values.length === expected.length &&
      values.every((value: number, index: number): boolean =>
        nclose(value, expected[index]!, OFFSET_ROUNDING),
      )
    );
  }
  const { keys, sample } = AutoMovieEngineSequence.prepareSampleClip(clip);
  const translation = keys.indexOf("node:lantern:translation");
  const rotation = keys.indexOf("node:lantern:rotation");
  TestValidator.predicate(
    "the bone-local offset is already in the correct world frame at each end",
    [0.5, 1.5].every((seconds: number): boolean => {
      const channels = sample(seconds);
      return (
        matches(channels[translation]!.value, [3, 1, -1]) &&
        matches(
          channels[rotation]!.value,
          [0.5, 0.5, -0.5, 0.5],
        )
      );
    }),
  );

  const ridden: IAutoMovieClip = AutoMovieEngineCoupling.compileAttach({
    ...input,
    parentTransformAt: (seconds: number): IAutoMovieTransform | null =>
      seconds < 1 ? null : { ...parent, translation: { x: 0, y: 2, z: 0 } },
  });
  const placed = AutoMovieEngineSequence.prepareSampleClip(ridden);
  const lantern = placed.keys.indexOf("node:lantern:translation");
  TestValidator.predicate(
    "a ridden frame replaces the staged parent only where its reader supplies one",
    matches(
      placed.sample(0.5)[lantern]!.value,
      [3, 1, -1],
    ) &&
      matches(
        placed.sample(1.5)[lantern]!.value,
        [0, 3, -1],
      ),
  );
  TestValidator.predicate(
    "an unrepresentable key count refuses before reading the parent frame",
    throwsError(
      (): IAutoMovieClip =>
        AutoMovieEngineCoupling.compileAttach({
          ...input,
          duration: Number.MAX_SAFE_INTEGER,
          fps: 2,
          parentTransformAt: (): never => {
            throw new Error("the frame callback must not be evaluated");
          },
        }),
      "key count exceeds the safe integer range",
    ),
  );
}

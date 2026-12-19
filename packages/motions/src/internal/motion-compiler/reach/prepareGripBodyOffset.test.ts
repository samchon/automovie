import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSurfacePatch,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
} from "@automovie/interface";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { prepareGripBodyOffset } from "./prepareGripBodyOffset";

function close(actual: number, expected: number): void {
  assert.ok(
    Math.abs(actual - expected) <= 1e-12,
    `${actual} differs from ${expected}`,
  );
}

function shift(
  left: IAutoMovieMotionHumanGrip.IShift["left"],
): IAutoMovieMotionHumanGrip.IShift {
  return { type: "shift", left };
}

describe("prepareGripBodyOffset", (): void => {
  test("resolves a proportional left shift on a level plane into the offset out axis", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
    const target: IAutoMovieMotionFrameTarget = {
      type: "world",
      transform: {
        position: { x: 0, y: 1, z: 0 },
        rotation: AutoMovieCoreQuaternion.identity(),
      },
    };
    const result: ReturnType<typeof prepareGripBodyOffset> = prepareGripBodyOffset(
      context,
      target,
      shift({ shares: { shoulderHalfWidth: 0.5 } }),
      0,
    );
    assert.ok(result.success);
    const distance: number = 0.5 * body.measure.shoulderHalfWidth;
    // A level plane's tangent is world forward (+Z); its out axis is
    // +Z x +Y = -X, opposite the frame's left (+X).
    assert.equal(result.value?.type, "offset");
    assert.equal(result.value?.up, 0);
    close(result.value?.out ?? NaN, -distance);
  });

  test("projects a vertical plane's left shift onto its out axis", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
    const target: IAutoMovieMotionFrameTarget = {
      type: "world",
      transform: {
        position: { x: 0, y: 1, z: 0 },
        rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90),
      },
    };
    const result: ReturnType<typeof prepareGripBodyOffset> = prepareGripBodyOffset(
      context,
      target,
      shift({ metres: 0.25 }),
      0,
    );
    assert.ok(result.success);
    // The wall's normal is +Z, its up axis is projected world up (+Y), and
    // its out axis is +Y x +Z = +X, the frame's left.
    assert.equal(result.value?.type, "offset");
    assert.equal(result.value?.up, 0);
    close(result.value?.out ?? NaN, 0.25);
  });

  test("returns an authored offset unchanged", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
    const target: IAutoMovieMotionFrameTarget = {
      type: "world",
      transform: {
        position: { x: 0, y: 1, z: 0 },
        rotation: AutoMovieCoreQuaternion.identity(),
      },
    };
    const authored: IAutoMovieMotionFrameTargetSurfacePatch.IOffset = {
      type: "offset",
      up: 0.04,
      out: -0.03,
    };
    const result: ReturnType<typeof prepareGripBodyOffset> = prepareGripBodyOffset(
      context,
      target,
      authored,
      0,
    );
    assert.ok(result.success);
    assert.equal(result.value, authored);
  });

  test("uses the core level-plane fallback and keeps its out axis", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
    // Rotate the level frame about its normal: the world up projection still
    // vanishes, so the core evaluator falls back to world forward projected
    // into the plane, and the left shift resolves against that axis.
    const target: IAutoMovieMotionFrameTarget = {
      type: "world",
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
      },
    };
    const result: ReturnType<typeof prepareGripBodyOffset> = prepareGripBodyOffset(
      context,
      target,
      shift({ metres: 0.2 }),
      0,
    );
    assert.ok(result.success);
    // The frame's left is world -Z, the tangent is world +Z, and out is
    // +Z x +Y = -X; the shift resolves as a pure negative up displacement.
    assert.equal(result.value?.type, "offset");
    close(result.value?.up ?? NaN, -0.2);
    close(result.value?.out ?? NaN, 0);
  });
});

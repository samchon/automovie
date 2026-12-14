import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieVector3 } from "@automovie/interface";

import { bendPrepareArm } from "./bendPrepareArm";

describe("bendPrepareArm", () => {
  const rest: IAutoMovieVector3[] = [];
  rest[AutoMovieEngineBoneIndex.leftUpperArm] = { x: 0.2, y: 1.4, z: 0 };
  rest[AutoMovieEngineBoneIndex.rightUpperArm] = { x: -0.2, y: 1.4, z: 0 };
  const body = { rest, measure: { upperArm: 0.3 } } as unknown as IAutoMovieMotionHumanBody;
  const shares = { out: 0.1, up: -0.5, forward: 0.3 };
  const standing = { root: { x: 0, y: 0, z: 0 }, yaw: 0 };

  test("offsets the hint from the shoulder by the shares of the upper arm, outward per side", () => {
    assert.ok(vclose(bendPrepareArm(body, "left", shares, 0)(standing), { x: 0.2 + 0.03, y: 1.4 - 0.15, z: 0.09 }, 1e-12));
    assert.ok(vclose(bendPrepareArm(body, "right", shares, 0)(standing), { x: -0.2 - 0.03, y: 1.4 - 0.15, z: 0.09 }, 1e-12));
  });

  test("widens the hint outward by the extra share", () => {
    assert.ok(vclose(bendPrepareArm(body, "left", shares, 0.05)(standing), { x: 0.2 + 0.045, y: 1.4 - 0.15, z: 0.09 }, 1e-12));
  });

  test("turns the offset around world up unless the carrier also tilts", () => {
    const hint = bendPrepareArm(body, "right", shares, 0);
    assert.ok(vclose(hint({ ...standing, yaw: 90 }), { x: 0.09, y: 1.25, z: 0.23 }, 1e-12));
    assert.ok(vclose(hint({ ...standing, yaw: 90, pitch: 90 }), { x: 1.25, y: -0.09, z: 0.23 }, 1e-12));
  });

  test("carries the hint with the root", () => {
    const moved = bendPrepareArm(body, "left", shares, 0)({ root: { x: 3, y: 0.5, z: -1 }, yaw: 0 });
    assert.ok(vclose(moved, { x: 3.23, y: 1.75, z: -0.91 }, 1e-12));
  });
});

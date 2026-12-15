import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBody } from "../../primitives/human/body/AutoMovieMotionHumanBody";
import { m1 } from "../../executable/population/human-parameters/internal/m1";
import { prepareHumanHandTargetFrame } from "./prepareHumanHandTargetFrame";

describe("prepareHumanHandTargetFrame", () => {
  const canonical = AutoMovieHumanCanonicalBody.prepare(m1, { id: "m1-hand-target-frame", mass: 75 });
  const created: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.create(
    canonical.skeleton,
    canonical.profile,
  );
  // A palm 125 mm along the rest hand's +Y, facing +X, fingers along +Y.
  const body: IAutoMovieMotionHumanBody = {
    ...created,
    surfaces: {
      ...created.surfaces,
      sockets: {
        ...created.surfaces.sockets,
        palmLeft: {
          bone: "leftHand",
          point: { x: 0, y: 0.125, z: 0 },
          normal: { x: 1, y: 0, z: 0 },
          forward: { x: 0, y: 1, z: 0 },
        },
      },
    },
  };
  const normal: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };
  const target: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };
  const root: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

  test("keeps a fixed frame's palm offset whatever the root, heading or edits", () => {
    const fixed = prepareHumanHandTargetFrame(body, "left", normal, { forward: { x: 0, y: 1, z: 0 } });
    const frame = fixed({ root, yaw: 0 });
    const initial = frame.place(target);
    // Editing returned values changes no later read.
    frame.rotation.x = 1;
    initial.rotation.w = 0;
    // The palm faces -X with fingers along +Y: the world matches the rest
    // axes up to the normal's flip about +Y, so the wrist stands the palm's
    // 125 mm below the target along -Y and keeps the identity rotation.
    const reread = fixed({ root: target, yaw: 90 }).place(target);
    assert.equal(reread.point.x, 1);
    assert.equal(reread.point.y, 0.875);
    assert.equal(reread.point.z, 1);
    assert.equal(reread.rotation.w, 1);
  });

  test("turns a live forward by the heading and falls back to +Y along the normal", () => {
    const moving = prepareHumanHandTargetFrame(body, "left", normal);
    // Yaw 0 points the fingers along +Z, so the palm's offset turns from +Y to +Z.
    const turned = moving({ root, yaw: 0 }).place(target).point;
    const roundoff: number = 16 * Number.EPSILON;
    assert.ok(Math.abs(turned.x - 1) <= roundoff);
    assert.ok(Math.abs(turned.y - 1) <= roundoff);
    assert.ok(Math.abs(turned.z - 0.875) <= roundoff);
    // Yaw 90 points the heading along the normal, so +Y is taken instead.
    const fallback = moving({ root, yaw: 90 }).place(target).point;
    assert.equal(fallback.y, 0.875);
    assert.equal(fallback.z, 1);
  });

  test("refuses a fixed forward parallel to the normal before any sample", () => {
    assert.throws(
      () => prepareHumanHandTargetFrame(body, "left", normal, { forward: { x: 1, y: 0, z: 0 } }),
      /must not be parallel/,
    );
  });
});

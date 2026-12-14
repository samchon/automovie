import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePose, IAutoMoviePoseState } from "@automovie/interface";

import { prepareDeadBlend } from "./prepareDeadBlend";

function pose(flexion: number, x: number, compression?: number): IAutoMoviePose {
  return {
    skeleton: "human",
    root: {
      translation: { x, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    joints: [{ bone: "neck", flexion, abduction: 0, twist: 0 }],
    ...(compression === undefined ? {} : { compression }),
  };
}

describe("prepareDeadBlend", () => {
  const source: IAutoMoviePoseState = {
    pose: pose(0, 0, 1),
    velocity: {
      joints: [],
      spins: [],
      linear: { x: 1, y: 0, z: 0 },
      angular: { x: 0, y: 0, z: 0 },
    },
  };
  const blend = prepareDeadBlend({ source, duration: 2, halflife: Infinity });

  test("fades from the extrapolated cut to the incoming pose by smoothstep", () => {
    // At 1 s of 2 the fade is 1/2: the root goes halfway from the extrapolated
    // (1, 0, 0) to (4, 0, 0), the neck halfway from 0° to 40°.
    const shown = blend(1, pose(40, 4));
    assert.deepEqual(shown.root!.translation, { x: 2.5, y: 0, z: 0 });
    assert.ok(Math.abs(shown.joints[0]!.flexion! - 20) <= 1e-9, `${shown.joints[0]!.flexion}`);
    // Only the cut sets a compression; the incoming pose's reads as 0.
    assert.equal(shown.compression, 0.5);
  });

  test("shows the cut pose up to the cut and the incoming pose from the fade's end", () => {
    const incoming: IAutoMoviePose = pose(40, 4);
    assert.equal(blend(0, incoming), source.pose);
    assert.equal(blend(2, incoming), incoming);
  });

  test("fades a joint only the cut names while bringing in a root only the incoming pose has", () => {
    const read = prepareDeadBlend({
      source: {
        pose: { skeleton: "rig", root: null, joints: [{ bone: "head", flexion: 40, abduction: null, twist: null }] },
        velocity: { linear: { x: 2, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 1 }, joints: [], spins: [] },
      },
      duration: 2,
      halflife: 1,
    });
    const incoming: IAutoMoviePose = {
      skeleton: "rig",
      root: { translation: { x: 4, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
      joints: [],
    };
    const middle: IAutoMoviePose = read(1, incoming);
    assert.ok(Math.abs(middle.root!.translation.x - (2 + 0.5 / Math.LN2)) <= 1e-12);
    assert.equal(middle.joints[0]!.bone, "head");
    assert.ok(Math.abs(middle.joints[0]!.flexion! - 20) <= 1e-9, `${middle.joints[0]!.flexion}`);
    assert.ok(Math.abs(read(2, incoming).root!.translation.x - 4) <= 1e-12);
  });

  test("sets no compression when neither pose has one", () => {
    const plain = prepareDeadBlend({ source: { ...source, pose: pose(0, 0) }, duration: 2, halflife: 1 });
    assert.equal("compression" in plain(1, pose(0, 0)), false);
  });
});

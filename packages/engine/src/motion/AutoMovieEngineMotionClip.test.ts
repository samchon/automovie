import type { IAutoMovieClip } from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineMotionClip as MotionClip } from "../index";

describe("AutoMovieEngineMotionClip.extractRoot", () => {
  const clip: IAutoMovieClip = {
    id: "walk",
    name: null,
    duration: 1,
    loop: "none",
    tracks: [
      {
        channel: { kind: "node", node: "hip", path: "translation" },
        times: [0, 1],
        values: [1, 2, 0, 3, 4, 0],
        interpolation: "linear",
      },
      {
        channel: { kind: "node", node: "hip", path: "rotation" },
        times: [0, 1],
        values: [0, 0, 0, 1, 0, Math.SQRT1_2, 0, Math.SQRT1_2],
        interpolation: "linear",
      },
      {
        channel: { kind: "node", node: "prop", path: "scale" },
        times: [0],
        values: [1, 1, 1],
        interpolation: "step",
      },
    ],
  };

  test("extracts horizontal travel and yaw while keeping the vertical key", () => {
    const result = MotionClip.extractRoot({ clip, node: "hip" });
    assert.ok(result.success);
    const { travel, clip: residual } = result.value;
    const translation = residual.tracks.find(
      ({ channel }) => channel.kind === "node" && channel.path === "translation",
    )!;
    // Removing the world X travel leaves the offset, which inverse yaw turns toward Z.
    assert.ok(Math.abs(translation.values[3]!) <= 1e-9);
    assert.equal(translation.values[4], 4);
    assert.ok(Math.abs(translation.values[5]! - 1) <= 1e-9);
    assert.equal(travel.position.x, 2);
    assert.ok(Math.abs(travel.rotation.y - Math.SQRT1_2) <= 1e-9);
  });

  test("distinguishes an absent node from a node with no motion tracks", () => {
    for (const [node, type] of [["absent", "node"], ["prop", "track"]] as const) {
      const result = MotionClip.extractRoot({ clip, node });
      assert.equal(result.success, false);
      assert.ok(!result.success);
      assert.equal(result.type, type);
    }
  });
});

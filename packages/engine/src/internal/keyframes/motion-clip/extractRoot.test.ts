import type { IAutoMovieClip, IAutoMovieTrack } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { extractRoot } from "./extractRoot";

const HALF: number = Math.SQRT1_2;

function walk(): IAutoMovieClip {
  return {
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
        // Identity, then a quarter turn about +Y.
        values: [0, 0, 0, 1, 0, HALF, 0, HALF],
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
}

function trackOf(
  tracks: readonly IAutoMovieTrack[],
  path: "translation" | "rotation",
): IAutoMovieTrack {
  return tracks.find(
    ({ channel }) => channel.kind === "node" && channel.path === path,
  )!;
}

describe("extractRoot", () => {
  test("moves the horizontal travel and yaw to the root and leaves the rest in place", () => {
    const result = extractRoot({ clip: walk(), node: "hip" });
    assert.ok(result.success);
    // The root moves (3, 4, 0) - (1, 2, 0) on x and z only: 2 m along x, with
    // the whole quarter yaw. The residual at 1 s is the frame seen from that
    // root: (3, 4, 0) - (2, 0, 0) = (1, 4, 0) turned back a quarter about +Y,
    // x' = x cos θ + z sin θ and z' = -x sin θ + z cos θ at θ = -90°, so (0, 4, 1).
    const { travel, clip, root } = result.value;
    assert.deepEqual(travel.position, { x: 2, y: 0, z: 0 });
    assert.ok(Math.abs(travel.rotation.y - HALF) <= 1e-12);
    assert.ok(Math.abs(travel.rotation.w - HALF) <= 1e-12);
    const local: readonly number[] = trackOf(clip.tracks, "translation").values;
    assert.deepEqual(local.slice(0, 3), [1, 2, 0]);
    assert.ok(Math.abs(local[3]!) <= 1e-12);
    assert.equal(local[4], 4);
    assert.ok(Math.abs(local[5]! - 1) <= 1e-12);
    // The residual rotation is what the yaw leaves: none.
    const turned: readonly number[] = trackOf(clip.tracks, "rotation").values;
    assert.ok(Math.abs(turned[5]!) <= 1e-12);
    assert.ok(Math.abs(Math.abs(turned[7]!) - 1) <= 1e-12);
    // The untouched track survives, and the root clip holds only the moved node.
    assert.ok(
      clip.tracks.some(
        ({ channel }) => channel.kind === "node" && channel.path === "scale",
      ),
    );
    assert.deepEqual(trackOf(root.tracks, "translation").values, [0, 0, 0, 2, 0, 0]);
  });

  test("keeps the root unturned when yaw is not extracted", () => {
    const result = extractRoot({ clip: walk(), node: "hip", yaw: false });
    assert.ok(result.success);
    assert.deepEqual(result.value.travel.rotation, { x: 0, y: 0, z: 0, w: 1 });
    // With no yaw the residual is only the translation left: (1, 4, 0).
    const local: readonly number[] = trackOf(
      result.value.clip.tracks,
      "translation",
    ).values;
    assert.deepEqual(local.slice(3), [1, 4, 0]);
  });

  test("refuses an absent node apart from a node with no motion tracks", () => {
    for (const [node, type] of [
      ["absent", "node"],
      ["prop", "track"],
    ] as const) {
      const result = extractRoot({ clip: walk(), node });
      assert.ok(!result.success);
      assert.equal(result.type, type);
      assert.equal(result.axis, "node");
    }
  });
});

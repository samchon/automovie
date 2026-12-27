import type { IAutoMovieResolvedFrameFixed } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ITrackEnd } from "./ITrackEnd";
import { instantRange } from "./instantRange";
import { readTrack } from "./readTrack";

const world: IAutoMovieResolvedFrameFixed = {
  type: "fixed", body: -1, link: -1, site: -1,
  transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
};
const end: ITrackEnd = {
  place: new Float64Array(3),
  placeRate: Float64Array.of(5, -5, 13),
  axes: Float64Array.of(-1, 0, 0, 0, -1, 0, 0, 0, 1),
  axesRate: new Float64Array(9),
};

describe("Track readings from a preceding turn", () => {
  test("each old component is read once to choose a half turn and check its jump", () => {
    for (const sign of [-1, 1]) {
      let reads = 0;
      const state = new Proxy(Float64Array.of(0, 0, sign * 3), {
        get(target, key) {
          if (key === "0" || key === "1" || key === "2") ++reads;
          return Reflect.get(target, key, target);
        },
      });
      const turn = { type: "direction", direction: "turnZ", from: world, to: world, surfaces: -1 } as const;
      const range = readTrack(end, null, 1, turn, 0, instantRange(0, state), null);
      assert.equal(reads, 3);
      assert.ok(range.type === "range");
      assert.equal(range.first, sign * 180);
      assert.equal(range.state?.[2], sign * Math.PI);
      const jump = readTrack(end, null, 1, turn, 0, instantRange(0, Float64Array.of(1, 0, 0)), null);
      assert.deepEqual(jump, { type: "open", missing: "a turn below a whole one", halve: true });
    }
  });

  test("speed counts every component of the difference from the wanted velocity", () => {
    const speed = {
      type: "speed", from: world, to: world, turning: false, want: { x: 2, y: -1, z: 1 },
    } as const;
    assert.deepEqual(readTrack(end, null, 1, speed, 0, null, null), instantRange(13));
  });
});

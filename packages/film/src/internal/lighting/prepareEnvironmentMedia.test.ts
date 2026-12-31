import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentWater,
  IAutoMovieFluidWavesGerstner,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareEnvironmentMedia } from "./prepareEnvironmentMedia";

const FINISH = { color: "#225588", roughness: 0.5 };
const MEDIUM = { absorption: 1, scattering: 0.1, anisotropy: 0 };

/** A wave whose crests stand 0.125 m high at each even metre of X at the start, and a count of its preparations. */
function swell(): { readonly waves: IAutoMovieFluidWavesGerstner; readonly prepared: () => number } {
  let reads: number = 0;
  return {
    waves: {
      type: "gerstner", level: 0, waves: [{
        length: 2, direction: { x: 1, y: 0, z: 0 }, steepness: 0,
        get amplitude(): number {
          ++reads;
          return 0.125;
        },
      }],
    },
    prepared: () => reads,
  };
}

/** A pool of 4 m at rest at 1 m, with its middle at 10 `index` + 2 m. */
function pool(index: number, waves: IAutoMovieFluidWavesGerstner, seen: boolean = true): IAutoMovieEnvironmentWater {
  return {
    id: `pool${index}`, height: 1, depth: 2, grade: { cut: 1, fill: 1 }, finish: FINISH, waves,
    outline: { type: "rectangle", x: 10 * index, z: 0, width: 4, depth: 4 },
    ...(seen && { medium: MEDIUM }),
  };
}

function coast(water: readonly IAutoMovieEnvironmentWater[]): IAutoMovieEnvironmentDeclaration {
  return {
    type: "environment", id: "coast", entries: [{
      type: "place", id: "bay", content: {
        type: "terrain", width: 100, depth: 10, tolerance: 0.01, finish: FINISH,
        relief: { type: "plane", height: 1 }, water,
      },
    }],
  };
}

test("tells waves under zero gravity and leaves the water at its rest level", () => {
  for (const [gravity, crest] of [[9.81, 1.125], [0, 1], [9.81, 1.125]] as const) {
    const media = prepareEnvironmentMedia(coast([pool(0, swell().waves)]), { gravity });
    assert.ok(media);
    assert.deepEqual(media.mediaAt({ x: 2, y: crest - 0.01, z: 2 }, 0), [MEDIUM]);
    assert.deepEqual(media.mediaAt({ x: 2, y: crest + 0.01, z: 2 }, 0), []);
    const told = media.faults.filter((fault) => fault.startsWith("bay/water/pool0: "));
    assert.equal(told.length, gravity === 0 ? 1 : 0);
  }
});

test.each([2, 4])("prepares the waves that %i waters share once, and none that no camera can see", (count) => {
  const shared = swell();
  const unseen = swell();
  const waters = Array.from({ length: count }, (_, index) => pool(index, shared.waves));
  const media = prepareEnvironmentMedia(coast([...waters, pool(count, unseen.waves, false)]));
  assert.ok(media);
  for (const second of [0, 0.5, 0])
    for (let index: number = 0; index <= count; ++index) {
      assert.deepEqual(media.mediaAt({ x: 10 * index + 2, y: 0.8, z: 2 }, second), index < count ? [MEDIUM] : []);
      assert.deepEqual(media.mediaAt({ x: 10 * index + 2, y: 1.2, z: 2 }, second), []);
    }
  assert.deepEqual([shared.prepared(), unseen.prepared()], [1, 0]);

  // Waters that each state waves of their own prepare as many seas.
  const own = waters.map(() => swell());
  prepareEnvironmentMedia(coast(own.map(({ waves }, index) => pool(index, waves))));
  assert.equal(own.reduce((sum, { prepared }) => sum + prepared(), 0), count);
});

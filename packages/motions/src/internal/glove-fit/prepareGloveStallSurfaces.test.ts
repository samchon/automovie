import type {
  AutoMovieHumanoidBone,
  IAutoMovieMeshSeparationQuery,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareGloveStallSurfaces } from "./prepareGloveStallSurfaces";

function triangle(values: number[]) {
  let reads: number = 0;
  const indices: number[] = new Proxy(values, {
    get(target: number[], key: string | symbol, receiver: unknown): unknown {
      if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
      return Reflect.get(target, key, receiver);
    },
  });
  return { indices, reads: (): number => reads };
}

function clears(query: IAutoMovieMeshSeparationQuery): boolean {
  const result: ReturnType<typeof query.separated> = query.separated(
    [{ x: 0.25, y: 0.25, z: 0 }], { clearance: 0.5, budget: { remaining: 100 } },
  );
  assert.ok(result.success);
  return result.value.certified;
}

test("cloth and cap connectivity bind once across interleaved glove positions", (): void => {
  const cloth: ReturnType<typeof triangle> = triangle([0, 1, 2]);
  const cap: ReturnType<typeof triangle> = triangle([3, 4, 5]);
  const bone: AutoMovieHumanoidBone = "rightThumbDistal";
  const prepared: ReturnType<typeof prepareGloveStallSurfaces> = prepareGloveStallSurfaces(
    6, cloth.indices, new Map([[bone, cap.indices]]),
  );
  assert.ok(prepared.success);
  assert.equal(cloth.reads(), 3);
  assert.equal(cap.reads(), 3);
  const bind: typeof prepared.value = prepared.value;
  // Both triangles contain the point's XY projection. Each crosses the
  // requested half-metre gap independently as its plane moves along Z.
  function pose(a: number, b: number): ReturnType<typeof bind> {
    return bind([0, 0, a, 1, 0, a, 0, 1, a, 0, 0, b, 1, 0, b, 0, 1, b], true);
  }
  const first: ReturnType<typeof bind> = pose(1, 0);
  const second: ReturnType<typeof bind> = pose(0, 1);
  for (const sample of [second, first, second, second, first]) {
    assert.ok(sample.cloth.success);
    assert.equal(clears(sample.cloth.value), sample === first);
    const entrance: ReturnType<typeof sample.entrance> = sample.entrance(bone);
    assert.ok(entrance?.success);
    assert.equal(sample.entrance(bone), entrance);
    assert.equal(clears(entrance.value), sample === second);
    assert.equal(sample.entrance("rightIndexDistal"), undefined);
  }
  assert.equal(cloth.reads(), 3);
  assert.equal(cap.reads(), 3);
  assert.equal(bind([0, 0, 0], true).cloth.success, false);
  assert.equal(prepareGloveStallSurfaces(3, [0, 1, 3], new Map()).success, false);
});

test("a bad entrance stays local to its distal probe", (): void => {
  const prepared: ReturnType<typeof prepareGloveStallSurfaces> = prepareGloveStallSurfaces(
    3, [0, 1, 2], new Map([["leftThumbDistal", [0, 1, 3]]]),
  );
  assert.ok(prepared.success);
  const positions: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];
  const before: ReturnType<typeof prepared.value> = prepared.value(positions, false);
  assert.ok(before.cloth.success);
  assert.equal(before.entrance("leftThumbDistal"), undefined);
  const sample: ReturnType<typeof prepared.value> = prepared.value(positions, true);
  assert.ok(sample.cloth.success);
  assert.equal(sample.entrance("leftIndexDistal"), undefined);
  assert.equal(sample.entrance("leftThumbDistal")?.success, false);
});

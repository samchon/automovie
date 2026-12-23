import type { AutoMovieVector3Tuple, IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import { prepareHumanSkinSurface } from "./prepareHumanSkinSurface";

type IPreparation = IAutoMovieModelProducts.ISkinPreparation;

test("a preparation without a needed bind station is refused", (): void => {
  const input: IPreparation = createRegisteredHumanSurvey();
  const kinds = (result: ReturnType<typeof prepareHumanSkinSurface>): unknown[] =>
    result.success ? [] : result.errors.map(({ kind, segments, value }) => [kind, segments, value]);

  const { bind, ...loose } = input;
  assert.ok(bind);
  for (const none of [loose, { ...loose, bind: [] }])
    assert.deepEqual(kinds(prepareHumanSkinSurface(none)), [["unsupported", ["human", "observations"], null]]);
  const [first] = bind;
  assert.deepEqual(kinds(prepareHumanSkinSurface({ ...loose, bind: bind.slice(1) })), [["reference", ["bind"], first!.id]]);
});

test("the measures of a person close one skin of a bounded size round the bind", (): void => {
  const input: IPreparation = createRegisteredHumanSurvey();
  const result: ReturnType<typeof prepareHumanSkinSurface> = prepareHumanSkinSurface(input);
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  const { mesh: { positions, indices, coordinates, owners }, options } = result.value;
  assertClosed(indices);

  // The skin holds every joint of the bind and spreads no further than twice their height.
  const joints: AutoMovieVector3Tuple[] = input.bind!.flatMap(({ stations }) => stations)
    .map(({ position: { x, y, z } }) => [z, y, x]);
  const heights: number[] = joints.map((joint) => joint[1]);
  const tall: number = Math.max(...heights) - Math.min(...heights);
  for (const axis of [0, 1, 2] as const) {
    let [low, high] = [Infinity, -Infinity];
    for (let i = axis; i < positions.length; i += 3)
      [low, high] = [Math.min(low, positions[i]!), Math.max(high, positions[i]!)];
    assert.ok(high - low < 2 * tall, `axis ${axis} spans ${high - low}`);
    for (const joint of joints)
      assert.ok(low < joint[axis] && joint[axis] < high, `${joint} lies outside ${low} to ${high} on axis ${axis}`);
  }
  assert.ok(positions.length / 3 >= 40_000 && positions.length / 3 <= 80_000, `${positions.length / 3} vertices`);

  // One sheet: every vertex is reached from the first one.
  const root: Uint32Array = Uint32Array.from({ length: positions.length / 3 }, (_, i) => i);
  const find = (i: number): number => {
    while (root[i] !== i) i = root[i] = root[root[i]!]!;
    return i;
  };
  for (let i = 0; i < indices.length; i += 3)
    for (const k of [1, 2]) root[find(indices[i + k]!)] = find(indices[i]!);
  assert.equal(new Set(Array.from(root, (_, i) => find(i))).size, 1);

  // Every part comes to the surface.
  const shown: Set<number> = new Set();
  for (let i = 0; i < coordinates.length; i += 3) shown.add(coordinates[i]!);
  assert.deepEqual(owners.filter((_, i) => !shown.has(i)), []);
  assert.deepEqual(options.eyePieces!.map(({ name }) => name), ["eye.globe.mirror", "eye.globe"]);
});

/** Every edge of a closed skin runs once each way. */
function assertClosed(indices: Uint32Array): void {
  const edges: Map<string, number> = new Map();
  for (let i = 0; i < indices.length; i += 3)
    for (let k = 0; k < 3; ++k) {
      const [a, b] = [indices[i + k]!, indices[i + (k + 1) % 3]!];
      const key: string = `${Math.min(a, b)}:${Math.max(a, b)}`;
      edges.set(key, (edges.get(key) ?? 0) + (a < b ? 1 : -1));
    }
  assert.ok([...edges.values()].every((count) => count === 0));
}

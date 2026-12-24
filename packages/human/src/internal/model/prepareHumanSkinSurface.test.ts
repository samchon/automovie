import type { AutoMovieVector3Tuple, IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { F1_PARAMETERS } from "../../executable/F1_PARAMETERS";
import { readHumanMouthRimSides } from "../skin-rig/readHumanMouthRimSides";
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

test("the measures of a person close one skin round the bind", (): void => {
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
  assert.ok(positions.length / 3 >= 40_000, `${positions.length / 3} vertices`);

  // One sheet: every vertex is reached from the first one.
  const root: Uint32Array = Uint32Array.from({ length: positions.length / 3 }, (_, i) => i);
  const find = (i: number): number => {
    while (root[i] !== i) i = root[i] = root[root[i]!]!;
    return i;
  };
  for (let i = 0; i < indices.length; i += 3)
    for (const k of [1, 2]) root[find(indices[i + k]!)] = find(indices[i]!);
  assert.equal(new Set(Array.from(root, (_, i) => find(i))).size, 1);

  // Every part comes to the surface but the hollow of the head behind each ear, whose walls the ear covers.
  const shown: Set<number> = new Set();
  for (let i = 0; i < coordinates.length; i += 3) shown.add(coordinates[i]!);
  assert.deepEqual(owners.filter((_, i) => !shown.has(i)).sort(), ["auricle.left.hollow", "auricle.right.hollow"]);
  assert.deepEqual(options.eyePieces!.map(({ name }) => name), ["eye.globe.mirror", "eye.globe"]);
});

test("the mouth of every person opens in one rim between lips that touch", (): void => {
  for (const params of [undefined, F1_PARAMETERS]) {
    const result: ReturnType<typeof prepareHumanSkinSurface> = prepareHumanSkinSurface(createRegisteredHumanSurvey(params && { params }));
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
    const { mesh: { positions, indices, coordinates, owners } } = result.value;
    // The reader refuses a rim of several loops.
    const sides: Int8Array = readHumanMouthRimSides(Array.from(indices), coordinates, owners, undefined, positions);
    const [upper, lower]: (readonly [across: number, up: number])[][] = [1, -1].map((side) => Array.from(sides.keys())
      .filter((v) => sides[v] === side && Math.abs(positions[3 * v + 2]!) < 0.01)
      .map((v) => [positions[3 * v + 2]!, positions[3 * v + 1]!] as const).sort((a, b) => a[0] - b[0]));
    assert.ok(upper!.length > 4 && lower!.length > 4, `${upper!.length} and ${lower!.length} places of the rim`);
    // The line between the lips is a curve, so both are read at one place across.
    const gaps: number[] = upper!.flatMap(([across, up]) => {
      const next: number = lower!.findIndex(([at]) => at > across);
      if (next < 1) return [];
      const [[from, low], [to, high]] = [lower![next - 1]!, lower![next]!];
      return [up - low - (high - low) * (across - from) / (to - from)];
    });
    assert.ok(gaps.length > 4 && Math.min(...gaps) > 0, `The closed lips cross by ${-1000 * Math.min(...gaps)} mm.`);
    const mean: number = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
    assert.ok(mean < 0.0005, `The closed lips stand ${1000 * mean} mm apart.`);
  }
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

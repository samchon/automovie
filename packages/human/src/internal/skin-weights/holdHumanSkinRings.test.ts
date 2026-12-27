import { nclose } from "@automovie/config";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { holdHumanSkinRings } from "./holdHumanSkinRings";
import { weighSkinRows } from "./weighSkinRows";

const still = { x: 0, y: 0, z: 0, w: 1 };
const [RINGS, AROUND]: readonly [number, number] = [41, 12];

/** A closed upright tube two metres high and 0.1 thick to each side, whose rings stand 0.05 apart from the top down. */
function tube(): { readonly positions: number[]; readonly indices: number[] } {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let r: number = 0; r < RINGS; ++r)
    for (let k: number = 0; k < AROUND; ++k) {
      const angle: number = 2 * Math.PI * k / AROUND;
      positions.push(0.1 * AutoMovieGeometryMath.cos(angle), 2 - 2 * r / (RINGS - 1), 0.1 * AutoMovieGeometryMath.sin(angle));
      if (r === 0) continue;
      const [a, b]: [number, number] = [AROUND * r + k, AROUND * r + (k + 1) % AROUND];
      indices.push(a - AROUND, b - AROUND, a, a, b - AROUND, b);
    }
  const [top, bottom]: [number, number] = [AROUND * RINGS, AROUND * RINGS + 1];
  positions.push(0, 2, 0, 0, 0, 0);
  for (let k: number = 0; k < AROUND; ++k) {
    const next: number = (k + 1) % AROUND;
    indices.push(top, next, k, bottom, AROUND * (RINGS - 1) + k, AROUND * (RINGS - 1) + next);
  }
  return { positions, indices };
}

const at = (bone: string, y: number): IAutoMovieResolvedBone => ({ bone, localRotation: still, worldRotation: still, worldPosition: { x: 0, y, z: 0 } });
const REST: readonly IAutoMovieResolvedBone[] = [at("trunk", 1.95), at("limb", 1), at("end", 0.05)];

test("a refined trunk cut is distinct from its requested level and the final limb owners", (): void => {
  const { positions, indices } = tube();
  // Lift the floor by 250 mm. The limb occupies the trunk down to 963 mm
  // above the floor. Its own cut and the first free trunk plane cross the
  // same band of triangles between 950 and 1000 mm.
  const input = {
    positions: positions.map((x, i) => i % 3 === 1 ? x + 0.25 : x), indices,
    rest: [at("trunk", 1.8), at("limb", 1.25), at("end", 1.213), at("missing", 3.25)],
    holds: [
      { bone: "limb", toward: "end", height: 0.975 },
      { bone: "trunk", toward: null, height: 0.986 },
      { bone: "missing", toward: null, height: 3 },
    ],
  };
  const plain = holdHumanSkinRings(input);
  const planes: [string, number][] = [];
  const observed = holdHumanSkinRings({ ...input, onTrunkPlane: (bone, y) => planes.push([bone, y]) });
  assert.deepEqual(observed, plain);
  assert.deepEqual(observed.missing, ["missing"]);
  assert.equal(observed.held.size, 2 * AROUND);
  assert.deepEqual([...new Set(observed.held.values())], ["limb"]);
  assert.deepEqual(planes.map(([bone]) => bone), ["trunk"]);
  // On a 1.25 mm grid from 986 mm, 962.25 clears the limb and 963.5 does not.
  assert.ok(nclose(planes[0]![1], 1.21225, 1e-12));
});

test("no turn of a limb reaches past its two rings, and the skin blends between them", (): void => {
  const { positions, indices } = tube();
  const { held } = holdHumanSkinRings({
    positions, indices, rest: REST,
    holds: [{ bone: "trunk", toward: null, height: 1.225 }, { bone: "limb", toward: "end", height: 0.875 }],
  });
  const palette: readonly string[] = REST.map(({ bone }) => bone);
  const shareAt = (slot: number, rings: ReadonlyMap<number, string>): number[] => {
    const { starts, counts, slots, weights } = weighSkinRows({
      positions, indices, palette, rest: REST, parents: new Map([["trunk", null], ["limb", "trunk"], ["end", "limb"]]),
      helpers: [], given: new Map(), ends: new Map([["end", [{ x: 0, y: 0.02, z: 0 }]]]),
      held: new Map(), rings: { limbs: ["limb"], bones: rings }, plates: new Int32Array(positions.length / 3).fill(-1),
    });
    return Array.from({ length: RINGS }, (_, r) => {
      const v: number = AROUND * r;
      return Array.from({ length: counts[v]! }, (__, k) => (slots[starts[v]! + k] === slot ? weights[starts[v]! + k]! : 0)).reduce((a, b) => a + b, 0);
    });
  };
  const [limb, trunk]: readonly (readonly number[][])[] = [1, 0].map((slot) => [shareAt(slot, new Map()), shareAt(slot, held)]);
  // Rings 15 and 16 lie at 1.25 and 1.2, and rings 22 and 23 at 0.9 and 0.85.
  for (const r of [14, 15, 16]) assert.ok(limb![0]![r]! > 0.001 && limb![1]![r]! < 1e-9, `${r}: ${limb![0]![r]} and ${limb![1]![r]}`);
  for (const r of [22, 23, 24]) assert.ok(trunk![0]![r]! > 0.001 && trunk![1]![r]! < 1e-9, `${r}: ${trunk![0]![r]} and ${trunk![1]![r]}`);
  for (let r: number = 17; r < 23; ++r) assert.ok(limb![1]![r]! > limb![1]![r - 1]!, `${r}: ${limb![1]![r]} after ${limb![1]![r - 1]}`);
});

test("a ring takes nothing from the bones of the trunk that part the skin there", (): void => {
  const { positions, indices } = tube();
  // The ring runs over the joint of two bones of the trunk, and the limb begins a metre under it.
  const rest: readonly IAutoMovieResolvedBone[] = [at("low", 1.95), at("high", 1.5), at("limb", 0.5)];
  const { held } = holdHumanSkinRings({ positions, indices, rest, holds: [{ bone: "high", toward: null, height: 1.525 }] });
  const palette: readonly string[] = rest.map(({ bone }) => bone);
  const [open, ringed] = [new Map<number, string>(), held].map((bones) => weighSkinRows({
    positions, indices, palette, rest, parents: new Map([["low", null], ["high", "low"], ["limb", "high"]]),
    helpers: [], given: new Map(), ends: new Map([["limb", [{ x: 0, y: 0.02, z: 0 }]]]),
    held: new Map(), rings: { limbs: ["limb"], bones }, plates: new Int32Array(positions.length / 3).fill(-1),
  }));
  const shareOf = (rows: ReturnType<typeof weighSkinRows>, v: number): number =>
    Array.from({ length: rows.counts[v]! }, (_, k) => (rows.slots[rows.starts[v]! + k] === 1 ? rows.weights[rows.starts[v]! + k]! : 0)).reduce((a, b) => a + b, 0);
  assert.equal(held.size, 2 * AROUND);
  for (const v of held.keys()) assert.ok(shareOf(open!, v) > 0.1 && shareOf(open!, v) < 0.9);
  for (let v: number = 0; v < AROUND * RINGS; ++v) assert.ok(Math.abs(shareOf(open!, v) - shareOf(ringed!, v)) < 1e-3, `${v}: ${shareOf(open!, v)} and ${shareOf(ringed!, v)}`);
});

test("a limb that runs over the middle of the body all the way gets no ring", (): void => {
  const { positions, indices } = tube();
  const right: number = positions.length / 3;
  const pair: number[] = [...positions.map((one, i) => (i % 3 === 2 ? one + 0.09 : one)), ...positions.map((one, i) => (i % 3 === 2 ? one - 0.09 : one))];
  const rest: readonly IAutoMovieResolvedBone[] = [
    { ...at("limb", 1), worldPosition: { x: 0, y: 1, z: 0.09 } }, { ...at("end", 0.05), worldPosition: { x: 0, y: 0.05, z: 0.3 } },
  ];
  const { held, missing } = holdHumanSkinRings({
    positions: pair, indices: [...indices, ...indices.map((v) => v + right)], rest, holds: [{ bone: "limb", toward: "end", height: 0.8 }],
  });
  // The tube reaches 10 mm over the middle, so no ring of it lies clear, and the skin blends there as elsewhere.
  assert.equal(held.size, 0);
  assert.deepEqual(missing, ["limb"]);
});

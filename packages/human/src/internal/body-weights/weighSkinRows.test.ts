import { AutoMovieGeometrySkinning } from "@automovie/geometry";
import type { IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanHelper } from "../skin-rig/IHumanHelper";
import { prepareTwistShares } from "./prepareTwistShares";
import { weighSkinRows } from "./weighSkinRows";

const still = { x: 0, y: 0, z: 0, w: 1 };
const RINGS: number = 21;
const AROUND: number = 8;

/** A closed tube of radius 0.1 m about +X from 0 to 2 m, facing outward. */
function tube(): { positions: number[]; indices: number[] } {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let r: number = 0; r < RINGS; ++r)
    for (let k: number = 0; k < AROUND; ++k) {
      const angle: number = (2 * Math.PI * k) / AROUND;
      positions.push((2 * r) / (RINGS - 1), 0.1 * Math.cos(angle), 0.1 * Math.sin(angle));
      if (r === 0) continue;
      const [a, b] = [AROUND * r + k, AROUND * r + ((k + 1) % AROUND)];
      indices.push(a - AROUND, a, b - AROUND, a, b, b - AROUND);
    }
  positions.push(0, 0, 0, 2, 0, 0);
  const [near, far] = [AROUND * RINGS, AROUND * RINGS + 1];
  for (let k: number = 0; k < AROUND; ++k) {
    const next: number = (k + 1) % AROUND;
    indices.push(near, k, next, far, AROUND * (RINGS - 1) + next, AROUND * (RINGS - 1) + k);
  }
  return { positions, indices };
}

const REST: readonly IAutoMovieResolvedBone[] = [["post", 0.05], ["boom", 1]].map(([bone, x]) => ({
  bone: bone as string, localRotation: still, worldPosition: { x: x as number, y: 0, z: 0 }, worldRotation: still,
}));

/** A helper of the boom at a fraction of the metre that it is long. */
function twist(bone: string, fraction: number): IHumanHelper {
  return {
    bone, parent: "boom",
    rest: { translation: { x: fraction, y: 0, z: 0 }, rotation: still, scale: { x: 1, y: 1, z: 1 } },
    constraint: { flexion: null, abduction: null, twist: null },
    segmentTwist: { parent: null, end: null, fraction },
  };
}

function weigh(change: Partial<Parameters<typeof weighSkinRows>[0]> = {}): (vertex: number) => Map<string, number> {
  const { positions, indices } = tube();
  const count: number = positions.length / 3;
  const input: Parameters<typeof weighSkinRows>[0] = {
    positions, indices,
    coincident: Int32Array.from({ length: count }, (_, v) => v),
    palette: ["post", "boom", "near", "far"],
    rest: REST,
    parents: new Map([["post", null], ["boom", "post"]]),
    helpers: [], given: new Map(), ends: new Map([["boom", { x: 1.95, y: 0, z: 0 }]]),
    held: new Map(), plates: new Int32Array(count).fill(-1),
    ...change,
  };
  const rows = weighSkinRows(input);
  return (v) => new Map(
    Array.from({ length: rows.counts[v]! }, (_, k): [string, number] => [
      input.palette[rows.slots[rows.starts[v]! + k]!]!, rows.weights[rows.starts[v]! + k]!,
    ]),
  );
}

describe("weighSkinRows", (): void => {
  test("the skin follows the bone inside it, and both near the joint", (): void => {
    const row = weigh();
    assert.ok(row(AROUND * 3).get("post")! > 0.95);
    assert.ok(row(AROUND * 17).get("boom")! > 0.95);
    const joint = row(AROUND * 10);
    assert.ok(joint.get("post")! > 0.1 && joint.get("boom")! > 0.1);
    for (let v: number = 0; v < AROUND * RINGS; ++v)
      assert.ok(Math.abs([...row(v).values()].reduce((a, b) => a + b, 0) - 1) < 1e-9);
  });

  test("the turn of a thin limb reaches less far over a body than the body is deep", (): void => {
    // The same tube and joint, with a thin limb, with one as thick as the tube and a thicker one.
    const { positions, indices } = tube();
    const vertices = { positions, indices };
    const bones = [
      [[{ x: 0.05, y: 0, z: 0 }, { x: 0.99, y: 0, z: 0 }]],
      [[{ x: 1, y: 0, z: 0 }, { x: 1.95, y: 0, z: 0 }]],
    ] as const;
    const share = (radius: number): number => {
      const joint = [{ at: { x: 1, y: 0, z: 0 }, radius }];
      return AutoMovieGeometrySkinning.weighBones(vertices, bones, undefined, joint).weights[1]![AROUND * 9]!;
    };
    assert.ok(share(0.01) < share(0.1));
    assert.ok(Math.abs(share(1) - share(0.1)) < 1e-9);
  });

  test("a vertex that cannot see its nearest bone follows the nearest one that it sees", (): void => {
    // The rod lies just outside the tube, nearer to its top than the bone inside.
    const outside = [[{ x: 0.5, y: 0.12, z: 0 }, { x: 1.5, y: 0.12, z: 0 }]] as const;
    const inside = [[{ x: 0.05, y: 0, z: 0 }, { x: 1.95, y: 0, z: 0 }]] as const;
    const { weights } = AutoMovieGeometrySkinning.weighBones(tube(), [outside, inside]);
    assert.ok(weights[1]!.every((share) => share > 1 - 1e-9));
  });

  test("a held vertex follows its joint alone and a plate the one it follows most", (): void => {
    const plates: Int32Array = new Int32Array(AROUND * RINGS + 2).fill(-1);
    const [first, second]: [number, number] = [AROUND * 13, AROUND * 14];
    plates[first] = plates[second] = 0;
    const row = weigh({ held: new Map([[AROUND * 15, 0]]), plates });
    assert.deepEqual([...row(AROUND * 15)], [["post", 1]]);
    for (const v of [first, second]) assert.deepEqual([...row(v)], [["boom", 1]]);
  });

  test("helpers take the whole share of their bone by where the skin lies between them", (): void => {
    const row = weigh({ helpers: [twist("far", 0.75), twist("near", 0.25)] });
    const middle = row(AROUND * 15);
    assert.equal(middle.has("boom"), false);
    assert.ok(Math.abs(middle.get("near")! - middle.get("far")!) < 1e-9);
    assert.equal(row(AROUND * 19).has("near"), false);
  });
});

describe("prepareTwistShares", (): void => {
  test("shares add up to one and reach whole at each helper and beyond the last ones", (): void => {
    const shares = prepareTwistShares(REST, [twist("near", 0.25), twist("far", 0.75)]);
    assert.deepEqual([...shares.keys()], ["boom"]);
    const at = (x: number): [string, number][] => shares.get("boom")!({ x, y: 0.1, z: 0 }).map(({ bone, share }) => [bone, share]);
    assert.deepEqual(at(0.5), [["near", 1]]);
    assert.deepEqual(at(1.25), [["near", 1], ["far", 0]]);
    assert.deepEqual(at(1.5), [["near", 0.5], ["far", 0.5]]);
    assert.deepEqual(at(2.5), [["far", 1]]);
  });
});

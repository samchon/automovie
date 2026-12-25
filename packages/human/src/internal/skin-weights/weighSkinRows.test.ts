import {
  AutoMovieGeometryMeshRayQueryOperations,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import type { IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanHelper } from "../skin-rig/IHumanHelper";
import { prepareTwistShares } from "./prepareTwistShares";
import { weighSkinRows } from "./weighSkinRows";

const still = { x: 0, y: 0, z: 0, w: 1 };
const RINGS: number = 21;
const AROUND: number = 8;

/** A closed tube about +X from 0 to 2 m, facing outward, 0.1 m thick to each side unless stated. */
function tube(radius: number = 0.1): { positions: number[]; indices: number[] } {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let r: number = 0; r < RINGS; ++r)
    for (let k: number = 0; k < AROUND; ++k) {
      const angle: number = (2 * Math.PI * k) / AROUND;
      positions.push((2 * r) / (RINGS - 1), radius * Math.cos(angle), radius * Math.sin(angle));
      if (r === 0) continue;
      const [a, b] = [AROUND * r + k, AROUND * r + ((k + 1) % AROUND)];
      indices.push(a - AROUND, b - AROUND, a, a, b - AROUND, b);
    }
  positions.push(0, 0, 0, 2, 0, 0);
  const [near, far] = [AROUND * RINGS, AROUND * RINGS + 1];
  for (let k: number = 0; k < AROUND; ++k) {
    const next: number = (k + 1) % AROUND;
    indices.push(near, next, k, far, AROUND * (RINGS - 1) + k, AROUND * (RINGS - 1) + next);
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
    palette: ["post", "boom", "near", "far"],
    rest: REST,
    parents: new Map([["post", null], ["boom", "post"]]),
    helpers: [], given: new Map(), ends: new Map([["boom", [{ x: 1.95, y: 0, z: 0 }]]]),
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
    // The rod lies outside the 8-sided tube's tangent planes, nearer to its top (0.05 m) than the bone inside (0.10 m).
    const outside = [[{ x: 0.5, y: 0.15, z: 0 }, { x: 1.5, y: 0.15, z: 0 }]] as const;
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

  test("builds one mesh ray caster and passes it to weighBones for identical weights", (): void => {
    const { positions, indices } = tube();
    const count: number = positions.length / 3;
    let builds: number = 0;
    let nearestCalls: number = 0;
    let blockedCalls: number = 0;
    const baseInput: Parameters<typeof weighSkinRows>[0] = {
      positions,
      indices,
      palette: ["post", "boom", "near", "far"],
      rest: REST,
      parents: new Map([["post", null], ["boom", "post"]]),
      helpers: [],
      given: new Map(),
      ends: new Map([["boom", [{ x: 1.95, y: 0, z: 0 }]]]),
      held: new Map(),
      plates: new Int32Array(count).fill(-1),
    };
    const reused = weighSkinRows({
      ...baseInput,
      createRayCaster: (mesh) => {
        ++builds;
        const inner = AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster(mesh);
        return {
          ...inner,
          nearest: (...args) => {
            ++nearestCalls;
            return inner.nearest(...args);
          },
          blocked: (...args) => {
            ++blockedCalls;
            return inner.blocked(...args);
          },
        };
      },
    });
    assert.equal(builds, 1);
    assert.ok(nearestCalls > 0);
    assert.ok(blockedCalls > 0);
    const direct = weighSkinRows(baseInput);
    assert.deepEqual(reused, direct);
  });
});

/** The weights of the vertices of a skin over a chain of bones that starts with the root. */
function chain(
  { positions, indices }: { readonly positions: readonly number[]; readonly indices: readonly number[] },
  places: readonly (readonly [bone: string, parent: string | null, x: number, y: number])[],
  ends: readonly (readonly [bone: string, x: number, y: number])[],
): (vertex: number) => Map<string, number> {
  return weigh({
    positions, indices,
    palette: places.map(([bone]) => bone),
    rest: places.map(([bone, , x, y]): IAutoMovieResolvedBone => ({
      bone, localRotation: still, worldPosition: { x, y, z: 0 }, worldRotation: still,
    })),
    parents: new Map(places.map(([bone, parent]) => [bone, parent])),
    ends: new Map(ends.map(([bone, x, y]) => [bone, [{ x, y, z: 0 }]])),
    plates: new Int32Array(positions.length / 3).fill(-1),
  });
}

describe("weighSkinRows on other bodies", (): void => {
  test("the ends of a thin tube follow their own bone alone", (): void => {
    const row = weigh(tube(0.04));
    for (let k: number = 0; k < AROUND; ++k) {
      assert.ok((row(k).get("boom") ?? 0) < 1 / 255);
      assert.ok((row(AROUND * (RINGS - 1) + k).get("post") ?? 0) < 1 / 255);
    }
    for (let v: number = 0; v < AROUND * RINGS + 2; ++v)
      assert.ok(Math.abs([...row(v).values()].reduce((a, b) => a + b, 0) - 1) < 1e-6);
  });

  test("a trunk takes nothing from an arm that hangs five millimetres beside it", (): void => {
    const trunk = tube();
    const count: number = trunk.positions.length / 3;
    const beside: number[] = trunk.positions.map((p, k) => (k % 3 === 1 ? p + 0.205 : p));
    const row = chain(
      { positions: [...trunk.positions, ...beside], indices: [...trunk.indices, ...trunk.indices.map((v) => v + count)] },
      [["trunk", null, 0.05, 0], ["arm", "trunk", 0.05, 0.205]],
      [["trunk", 1.95, 0], ["arm", 1.95, 0.205]],
    );
    for (let v: number = 0; v < count; ++v) {
      assert.deepEqual([...row(v).keys()], ["trunk"]);
      // The root of the arm sees the piece that leads to it from the trunk.
      if (v >= AROUND * 6 && v < AROUND * RINGS) assert.ok(row(count + v).get("arm")! > 0.95);
    }
  });

  test("a tail of six joints is bound by the same function", (): void => {
    const names: string[] = Array.from({ length: 6 }, (_, k): string => `tail${k}`);
    const row = chain(
      tube(0.05),
      names.map((name, k) => [name, names[k - 1] ?? null, 0.05 + 0.32 * k, 0] as const),
      [["tail5", 1.95, 0]],
    );
    const followed: Set<string> = new Set();
    for (let v: number = 0; v < AROUND * RINGS; ++v) {
      const weights = [...row(v)];
      assert.ok(weights.length > 0);
      followed.add(weights.reduce((best, one) => (one[1] > best[1] ? one : best))[0]);
    }
    assert.deepEqual([...followed].sort(), names);
  });

  test("a limb keeps its weights away from the joint, whatever angle it rests at", (): void => {
    // The half beyond the joint turns about it, and the ring at the joint by half of the angle.
    const { positions, indices } = tube(0.05);
    const rows = [20, 45, 90].map((degrees) => {
      const angle: number = (degrees * Math.PI) / 180;
      const bent: number[] = [];
      for (let v: number = 0; v < positions.length; v += 3) {
        const [x, y, z] = [positions[v]! - 1, positions[v + 1]!, positions[v + 2]!];
        const turn: number = x > 1e-9 ? angle : x < -1e-9 ? 0 : angle / 2;
        bent.push(1 + x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn), z);
      }
      return chain(
        { positions: bent, indices },
        [["trunk", null, 0.05, 0], ["arm", "trunk", 1, 0]],
        [["arm", 1 + 0.95 * Math.cos(angle), 0.95 * Math.sin(angle)]],
      );
    });
    // The rings stand two radii apart. Heat `1 / d²` at one radius from the bone fades along the tube
    // to `3 - √8`, about a sixth, from ring to ring, so what the bend changes at the joint is 5e-3 of
    // a share three rings away and 9e-4 four rings away. The armpit ends where that is under 1e-3.
    const armpit: number = Math.ceil(Math.log(1e-3) / Math.log(3 - Math.sqrt(8)));
    for (let ring: number = 0; ring < RINGS; ++ring) {
      if (Math.abs(ring - 10) < armpit) continue;
      for (let k: number = 0; k < AROUND; ++k) {
        const [low, ...others] = rows.map((row) => row(AROUND * ring + k).get("arm") ?? 0);
        for (const other of others) assert.ok(Math.abs(other - low!) < 1e-3, `ring ${ring}: ${low} and ${other}`);
      }
    }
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

import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanBone } from "../skin-rig/IHumanBone";
import { deriveSkinFolds } from "./deriveSkinFolds";

/** Edges of a square of the skin, metres. */
const EDGE: number = 0.1;
const LOW: readonly number[] = [-0.2, 0, -1];
const HIGH: readonly number[] = [0.3, 2, 1];

/** A closed box from `LOW` to `HIGH` in squares of `EDGE`, facing outward. */
function box(): { positions: number[]; indices: number[] } {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let axis: number = 0; axis < 3; ++axis)
    for (const side of [LOW, HIGH]) {
      const [u, v]: [number, number] = [(axis + 1) % 3, (axis + 2) % 3];
      const [across, up] = [u, v].map((k) => Math.round((HIGH[k]! - LOW[k]!) / EDGE)) as [number, number];
      const start: number = positions.length / 3;
      for (let j: number = 0; j <= up; ++j)
        for (let i: number = 0; i <= across; ++i) {
          const place: number[] = [];
          place[axis] = side[axis]!;
          place[u] = LOW[u]! + EDGE * i;
          place[v] = LOW[v]! + EDGE * j;
          positions.push(...place);
          if (i === across || j === up) continue;
          const [p, q, r, s] = [0, 1, across + 1, across + 2].map((k) => start + (across + 1) * j + i + k) as [number, number, number, number];
          indices.push(...(side === HIGH ? [p, q, s, p, s, r] : [p, s, q, p, r, s]));
        }
    }
  return { positions, indices };
}
const { positions: POSITIONS, indices: INDICES } = box();
const still = { x: 0, y: 0, z: 0, w: 1 };

/** A leg that hangs down: a root at 1.5 m, a hock at 1 m, a hoof at 0.5 m. */
const REST: readonly IAutoMovieResolvedBone[] = [["root", 1.5], ["hock", 1], ["hoof", 0.5]].map(([bone, y]) => ({
  bone: bone as string, localRotation: still, worldPosition: { x: 0, y: y as number, z: 0 }, worldRotation: still,
}));

/** A bend about +Z takes a hanging bone towards +X. */
const AXES = {
  flexion: { x: 0, y: 0, z: 1 }, abduction: { x: 1, y: 0, z: 0 }, twist: { x: 0, y: 1, z: 0 },
};

function derive(
  flexion: { min: number; max: number } | null, neutral: number = 0,
  positions: number[] = POSITIONS, rest: readonly IAutoMovieResolvedBone[] = REST, given: string[] = [],
): IAutoMovieMeshSkinCorrectives {
  const bones: Pick<IHumanBone, "bone" | "parent" | "constraint">[] = [
    { bone: "root", parent: null, constraint: { flexion: { min: -180, max: 180 }, abduction: null, twist: null } },
    { bone: "hock", parent: "root", constraint: { flexion, abduction: null, twist: { min: -90, max: 90 } } },
    { bone: "hoof", parent: "hock", constraint: null },
  ];
  return deriveSkinFolds(
    { positions, indices: INDICES }, rest, bones,
    { axes: { hock: AXES }, rests: { hock: { flexion: { sign: 1, neutral } } } }, new Set(given),
  );
}

describe("deriveSkinFolds", (): void => {
  test("a fold lies where the joint meets the skin on the side to which it bends", (): void => {
    const { folds } = derive({ min: 0, max: 120 });
    assert.equal(folds.length, 1);
    const [{ center, radius, swings }] = folds as [IAutoMovieMeshSkinCorrectives.IFold];
    assert.ok(AutoMovieGeometryMath.hypot(center.x - 0.3, center.y - 1, center.z) < 1e-9);
    assert.ok(Math.abs(radius.x - 0.3) < 1e-9 && radius.x === radius.y && radius.y === radius.z);
    const [{ bone, parent, axis, toward }] = swings as [IAutoMovieMeshSkinCorrectives.ISwing];
    assert.deepEqual([bone, parent], ["hock", "root"]);
    assert.ok(AutoMovieGeometryMath.hypot(axis.x, axis.y + 1, axis.z) < 1e-9);
    assert.ok(AutoMovieGeometryMath.hypot(toward.x - 1, toward.y, toward.z) < 1e-9);
  });

  test("a joint beside a deep body presses the skin next to it and not the far side", (): void => {
    // The straight way towards +X is 0.45 m long, and the skin lies 0.1 m in front of the joint.
    const beside = REST.map((bone) => ({ ...bone, worldPosition: { ...bone.worldPosition, x: -0.15, z: 0.9 } }));
    const [{ center, radius }] = derive({ min: 0, max: 120 }, 0, POSITIONS, beside).folds as [IAutoMovieMeshSkinCorrectives.IFold];
    assert.ok(Math.abs(center.z - 0.9) < 1e-9 && center.x < 0.1);
    assert.ok(radius.x < 0.25);
  });

  test("the range counts from the rest pose, and a bend short of the onset presses nothing", (): void => {
    const sides = (...given: Parameters<typeof derive>): number[] => derive(...given).folds.map(({ center }) => Math.sign(center.x));
    assert.deepEqual(sides({ min: -10, max: 15 }), []);
    assert.deepEqual(sides({ min: -60, max: 60 }), [-1, 1]);
    assert.deepEqual(sides({ min: 0, max: 60 }, 50), [-1]);
    assert.deepEqual(sides(null), []);
  });

  test("a bone with a law of its own makes no fold, and neither does a joint outside the skin", (): void => {
    assert.deepEqual(derive({ min: -60, max: 60 }, 0, POSITIONS, REST, ["hock"]), { moved: new Uint32Array(0), folds: [] });
    const outside = REST.map((bone) => ({ ...bone, worldPosition: { ...bone.worldPosition, x: 3 } }));
    assert.deepEqual(derive({ min: 0, max: 60 }, 0, POSITIONS, outside).folds, []);
  });

  test("the vertices inside a fold are the ones it moves, and its passes grow with their number", (): void => {
    const { moved, folds } = derive({ min: 0, max: 60 });
    const [{ passes, radius }] = folds as [IAutoMovieMeshSkinCorrectives.IFold];
    const inside = Array.from({ length: POSITIONS.length / 3 }, (_, v) => v).filter((v) =>
      Math.abs(POSITIONS[3 * v]! - 0.3) < radius.x && Math.abs(POSITIONS[3 * v + 1]! - 1) < radius.y &&
      Math.abs(POSITIONS[3 * v + 2]!) < radius.z);
    assert.ok(inside.length > 0);
    assert.deepEqual(Array.from(moved), inside);
    // The reach is three edges, and a diagonal lengthens the mean edge.
    assert.ok(passes >= 1 && passes <= 3);
  });

  test("scans topology once, visits zero remote corners after indexing, and keeps the box depths, pass counts and sorted moved bits", (): void => {
    // Combine the main box with a remote disconnected box far away in Y.
    const remoteOffset: number = POSITIONS.length / 3;
    const combinedPositions: number[] = [...POSITIONS];
    for (let i: number = 0; i < POSITIONS.length; i += 3)
      combinedPositions.push(POSITIONS[i]!, POSITIONS[i + 1]! + 20, POSITIONS[i + 2]!);
    const combinedIndices: number[] = [
      ...INDICES,
      ...INDICES.map((v: number): number => v + remoteOffset),
    ];
    let totalIndexReads: number = 0;
    const reads = new Uint32Array(combinedIndices.length);
    const proxiedIndices: ArrayLike<number> = new Proxy(combinedIndices, {
      get(target, prop, receiver) {
        if (typeof prop === "string") {
          const n: number = Number(prop);
          if (Number.isInteger(n) && n >= 0 && n < target.length) {
            ++totalIndexReads;
            ++reads[n]!;
          }
        }
        return Reflect.get(target, prop, receiver);
      },
    });
    const positionReads: Int32Array = new Int32Array(combinedPositions.length);
    const proxiedPositions: ArrayLike<number> = new Proxy(combinedPositions, {
      get(target, prop, receiver) {
        if (typeof prop === "string") {
          const n: number = Number(prop);
          if (Number.isInteger(n) && n >= 0 && n < target.length)
            ++positionReads[n]!;
        }
        return Reflect.get(target, prop, receiver);
      },
    });
    const bones: Pick<IHumanBone, "bone" | "parent" | "constraint">[] = [
      { bone: "root", parent: null, constraint: { flexion: { min: -180, max: 180 }, abduction: null, twist: null } },
      { bone: "hock", parent: "root", constraint: { flexion: { min: -70, max: 120 }, abduction: { min: -60, max: 60 }, twist: null } },
      { bone: "hoof", parent: "hock", constraint: null },
    ];
    const result: IAutoMovieMeshSkinCorrectives = deriveSkinFolds(
      { positions: proxiedPositions, indices: proxiedIndices },
      REST,
      bones,
      { axes: { hock: AXES }, rests: { hock: { flexion: { sign: 1, neutral: 0 }, abduction: { sign: 1, neutral: 0 } } } },
      new Set(),
    );

    // Four folds together cost at most one read per corner on average.
    assert.equal(result.folds.length, 4);
    assert.ok(totalIndexReads <= combinedIndices.length);
    assert.ok(reads.every((count) => count <= 1));
    // Positions are read once during coordinate snapshotting; zero remote reads during press/depthOf/edgeAt.
    for (let i: number = 3 * remoteOffset; i < combinedPositions.length; ++i)
      assert.equal(positionReads[i], 1, `remote coord ${i} read ${positionReads[i]} times`);

    // A fold toward X touches the wall 2 or 3 squares away. In either
    // direction along Z the nearest wall is 2 squares off the axis, so
    // a ball tangent at the joint first touches it at diameter 4 squares.
    // Two plain edges per diagonal give a mean of about 1.14 squares.
    // The corresponding quarter-square spreads round to 1, 2 and 3 passes.
    const expectedMoved: Set<number> = new Set();
    for (const fold of result.folds) {
      const depth: number = fold.radius.x;
      const { center } = fold;
      const [squares, passes] = Math.abs(center.z) > EDGE ? [4, 3] as const
        : center.x < 0 ? [2, 1] as const : [3, 2] as const;
      assert.ok(Math.abs(depth - squares * EDGE) < 1e-9);
      assert.equal(fold.passes, passes);
      for (let v: number = 0; v < combinedPositions.length / 3; ++v) {
        if (
          Math.abs(combinedPositions[3 * v]! - center.x) < depth &&
          Math.abs(combinedPositions[3 * v + 1]! - center.y) < depth &&
          Math.abs(combinedPositions[3 * v + 2]! - center.z) < depth
        ) {
          expectedMoved.add(v);
        }
      }
    }
    const sortedExpectedMoved: Uint32Array = Uint32Array.from(
      [...expectedMoved].sort((a: number, b: number): number => a - b),
    );
    assert.deepEqual(result.moved, sortedExpectedMoved);
  });
});

for (const count of [32, 64])
  for (const active of [false, true])
    test(`${count} joints share one search for their children, active bend ${active}`, (): void => {
      const rest: IAutoMovieResolvedBone[] = [REST[0]!];
      const bones: Pick<IHumanBone, "bone" | "parent" | "constraint">[] = [
        { bone: "root", parent: null, constraint: null },
      ];
      let parents = 0;
      for (let i = 0; i < count; ++i) {
        const bone = i === 0 ? "hock" : `link${i}`;
        rest.push({ ...REST[1]!, bone });
        bones.push({
          bone,
          get parent(): string {
            ++parents;
            return "root";
          },
          constraint: {
            flexion: { min: 0, max: active && i === 0 ? 120 : 1 },
            abduction: null, twist: null,
          },
        });
      }
      let reads = 0;
      const countRows = (source: number[]) => new Proxy(source, {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(target, key);
        },
      });
      const result = deriveSkinFolds({
        positions: countRows(POSITIONS), indices: countRows(INDICES),
      }, rest, bones, { axes: { hock: AXES }, rests: {} }, new Set());
      const expected = derive({ min: 0, max: active ? 120 : 1 });
      assert.deepEqual(result, expected);
      // One visit to index children and one to enumerate the requested turns.
      assert.ok(parents <= 2 * count && reads <= (active ? POSITIONS.length + INDICES.length : 0),
        `${parents} parent reads and ${reads} mesh reads`);
    });

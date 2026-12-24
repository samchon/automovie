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
    assert.ok(Math.hypot(center.x - 0.3, center.y - 1, center.z) < 1e-9);
    assert.ok(Math.abs(radius.x - 0.3) < 1e-9 && radius.x === radius.y && radius.y === radius.z);
    const [{ bone, parent, axis, toward }] = swings as [IAutoMovieMeshSkinCorrectives.ISwing];
    assert.deepEqual([bone, parent], ["hock", "root"]);
    assert.ok(Math.hypot(axis.x, axis.y + 1, axis.z) < 1e-9);
    assert.ok(Math.hypot(toward.x - 1, toward.y, toward.z) < 1e-9);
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
});

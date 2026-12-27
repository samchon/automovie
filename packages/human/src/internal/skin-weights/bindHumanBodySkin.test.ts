import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanSkinPivot } from "./IHumanSkinPivot";
import { bindHumanBodySkin } from "./bindHumanBodySkin";

const still = { x: 0, y: 0, z: 0, w: 1 };
const none = { translation: { x: 0, y: 0, z: 0 }, rotation: still, scale: { x: 1, y: 1, z: 1 } };
const RINGS: number = 11;
const AROUND: number = 8;

/** The two tines of a fork, closed tubes of one metre along +X, half a metre apart. */
const TINES: readonly number[] = [0, 0.5];

describe("bindHumanBodySkin", (): void => {
  test("one bone draws the joints that it moves together, and each keeps skin of its own", (): void => {
    const positions: number[] = [];
    const indices: number[] = [];
    for (const beside of TINES) {
      const base: number = positions.length / 3;
      for (let r: number = 0; r < RINGS; ++r)
        for (let k: number = 0; k < AROUND; ++k) {
          const angle: number = (2 * Math.PI * k) / AROUND;
          positions.push(r / (RINGS - 1), beside + 0.05 * AutoMovieGeometryMath.cos(angle), 0.05 * AutoMovieGeometryMath.sin(angle));
          if (r === 0) continue;
          const [a, b]: [number, number] = [base + AROUND * r + k, base + AROUND * r + ((k + 1) % AROUND)];
          indices.push(a - AROUND, b - AROUND, a, a, b - AROUND, b);
        }
      const [near, far]: [number, number] = [base + AROUND * RINGS, base + AROUND * RINGS + 1];
      positions.push(0, beside, 0, 1, beside, 0);
      for (let k: number = 0; k < AROUND; ++k) {
        const next: number = (k + 1) % AROUND;
        const last: number = base + AROUND * (RINGS - 1);
        indices.push(near, base + next, base + k, far, last + k, last + next);
      }
    }
    const count: number = positions.length / 3;
    const place = (x: number, y: number): IAutoMovieVector3 => ({ x, y, z: 0 });
    const pivots: readonly IHumanSkinPivot[] = TINES.map((beside, i) => ({
      bone: `tine${i}`, carrier: "tines", parent: "handle", path: [place(0.5, beside), place(0.7, beside), place(0.95, beside)],
    }));
    const { boneIndices, weights, pivots: followed } = bindHumanBodySkin({
      positions, indices, pivots,
      palette: ["handle", "tines"],
      jointPositions: new Map([["handle", [0.05, 0, 0]], ["tines", [0.5, 0, 0]]]),
      bones: [
        { bone: "handle", parent: null, rest: none, constraint: null },
        { bone: "tines", parent: "handle", rest: none, constraint: null },
      ],
      restBones: [["handle", 0.05], ["tines", 0.5]].map(([bone, x]) => ({
        bone: bone as string, localRotation: still, worldRotation: still, worldPosition: place(x as number, 0),
      })),
      jointAxes: {}, restFrames: {}, helpers: [], given: new Map(), ends: new Map(), held: new Map(),
      plates: new Int32Array(count).fill(-1),
    }, { lap: (): void => {} });
    const shares = (v: number): number[] => {
      const row: number[] = [0, 0];
      for (let k: number = 8 * v; k < 8 * v + 8; ++k) {
        assert.ok(boneIndices[k]! < 2);
        const pivot: number = followed[k]!;
        assert.equal(pivot >= 0, boneIndices[k] === 1);
        if (pivot >= 0) row[pivot] = row[pivot]! + weights[k]!;
      }
      return row;
    };
    // The ring next to the end of each tine follows its own joint, and not the other's.
    for (const tine of [0, 1])
      for (let k: number = 0; k < AROUND; ++k) {
        const row: number[] = shares(tine * (AROUND * RINGS + 2) + AROUND * (RINGS - 2) + k);
        assert.ok(row[tine]! > 0.95 && row[1 - tine]! < 0.01, `tine ${tine}: ${row.join(", ")}`);
      }
  });
});

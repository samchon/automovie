import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";

import type { ISeededPlacement } from "../test/engine/ISeededPlacement";
import { makeRng } from "../test/engine/makeRng";
import { seededPlacement } from "../test/engine/seededPlacement";
import { measureMeshClearance } from "./measureMeshClearance";

const STEPS: number = 200;

function mesh(points: readonly IAutoMovieVector3[]): IAutoMovieMesh {
  return {
    positions: points.flatMap(({ x, y, z }: IAutoMovieVector3): number[] => [x, y, z]),
    indices: null,
    normals: null,
    uvs: null,
    skin: null,
  };
}

/** Three corners about the Z axis that hold the origin between them, near a height. */
function sheet(rng: () => number, height: number): IAutoMovieVector3[] {
  return [90, 210, 330].map((degrees: number): IAutoMovieVector3 => {
    const turn: number = ((degrees + 40 * rng() - 20) * Math.PI) / 180;
    const radius: number = 0.8 + 0.4 * rng();
    return { x: radius * Math.cos(turn), y: radius * Math.sin(turn), z: height + 0.4 * rng() - 0.2 };
  });
}

/** The shares of a triangle's corners at a place in plan. */
function shares([a, b, c]: readonly IAutoMovieVector3[], x: number, y: number): number[] {
  const area = (p: { x: number; y: number }, q: { x: number; y: number }, r: { x: number; y: number }): number =>
    (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  const whole: number = area(a!, b!, c!);
  const p: { x: number; y: number } = { x, y };
  return [area(p, b!, c!) / whole, area(a!, p, c!) / whole, area(a!, b!, p) / whole];
}

describe("the clearance of two sheets that are turned, moved and sized", () => {
  test("is the least gap that a scan of the plain pair finds, sized", () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const rng: () => number = makeRng(seed);
      const front: IAutoMovieVector3[] = sheet(rng, 1);
      const back: IAutoMovieVector3[] = sheet(rng, 0);
      let scanned: number = Infinity;
      for (let i: number = 0; i <= STEPS; ++i)
        for (let j: number = 0; j <= STEPS - i; ++j) {
          const w: number[] = [i / STEPS, j / STEPS, (STEPS - i - j) / STEPS];
          const at = (axis: "x" | "y" | "z"): number =>
            w.reduce((sum: number, share: number, k: number): number => sum + share * front[k]![axis], 0);
          const under: number[] = shares(back, at("x"), at("y"));
          if (Math.min(...under) < 0) continue;
          const floor: number = under.reduce((sum: number, share: number, k: number): number => sum + share * back[k]!.z, 0);
          scanned = Math.min(scanned, at("z") - floor);
        }
      for (const factor of [1e-3, 1, 1e3]) {
        const placed: ISeededPlacement = seededPlacement(rng, factor);
        const gaps = measureMeshClearance(
          mesh(front.map(placed.place)),
          mesh(back.map(placed.place)),
          placed.turn({ x: 0, y: 0, z: 1 }),
        );
        assert.equal(gaps.length, 1);
        const gap: number = gaps[0]!.minimum / factor;
        const rounding: number = 1e-12 * (1 + placed.reach / factor);
        // The scan can only miss the least gap, by the slope of the sheets over a step.
        assert.ok(gap <= scanned + rounding, `seed ${seed}, size ${factor}: ${gap} is above ${scanned}`);
        assert.ok(gap >= scanned - 0.05, `seed ${seed}, size ${factor}: ${gap} is far below ${scanned}`);
      }
    }
  });
});

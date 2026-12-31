import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHairStrands } from "./IHumanHairStrands";
import { emitHumanHairRibbons } from "./emitHumanHairRibbons";
import { thickenHumanHairRibbons } from "./thickenHumanHairRibbons";

const POINTS: number = 5;
const COUNT: number = 3;
const RADIUS: number = 0.0001;

/** Three hairs that hang beside a head around the origin. */
const STRANDS: IHumanHairStrands = {
  count: COUNT, points: POINTS,
  positions: Float64Array.from({ length: 3 * POINTS * COUNT }, (_: unknown, i: number): number => {
    const hair: number = Math.floor(i / (3 * POINTS));
    return [0.1, 0.05 - 0.02 * (Math.floor(i / 3) % POINTS), 0.01 * hair][i % 3]!;
  }),
  radii: new Float32Array(POINTS * COUNT).fill(RADIUS),
  tones: new Float32Array(COUNT).fill(1),
  keys: Uint32Array.of(3, 5, 8),
};

/** Greatest number of faces on one edge. */
function crowd(mesh: IAutoMovieMesh): number {
  const edges: Map<string, number> = new Map<string, number>();
  const { indices }: IAutoMovieMesh = mesh;
  for (let i: number = 0; i < indices!.length; i += 3)
    for (let side: number = 0; side < 3; ++side) {
      const a: number = indices![i + side]!;
      const b: number = indices![i + (side + 1) % 3]!;
      const key: string = `${Math.min(a, b)}:${Math.max(a, b)}`;
      edges.set(key, (edges.get(key) ?? 0) + 1);
    }
  return Math.max(...edges.values());
}

test("thickening reads each front attribute once for both sides", (): void => {
  for (const count of [1, 2]) {
    const mesh = emitHumanHairRibbons(
      STRANDS, { tilts: new Float32Array(3 * POINTS * COUNT) }, [0, 0, 0],
      new Float32Array(3 * POINTS * COUNT).fill(1), [0, 1].slice(0, count),
    );
    const expected = thickenHumanHairRibbons(mesh);
    let reads: number = 0;
    const watch = (data: number[] | Float32Array): number[] | Float32Array =>
      new Proxy(data, {
        get(target, property) {
          if (typeof property === "string" && /^\d+$/u.test(property)) ++reads;
          return Reflect.get(target, property);
        },
      });
    assert.deepEqual(thickenHumanHairRibbons({
      ...mesh,
      positions: watch(mesh.positions),
      normals: watch(mesh.normals!),
      colors: watch(mesh.colors!),
      uvs: watch(mesh.uvs!),
    }), expected);
    assert.equal(reads, 11 * 2 * count * POINTS);
  }
});

test("backs of ribbons have corners of their own, half a hair behind the front", () => {
  const thin: IAutoMovieMesh = emitHumanHairRibbons(
    STRANDS, { tilts: new Float32Array(3 * POINTS * COUNT) }, [0, 0, 0],
    new Float32Array(3 * POINTS * COUNT).fill(1), [0, 1, 2],
  );
  assert.equal(crowd(thin), 4);
  const thick: IAutoMovieMesh = thickenHumanHairRibbons(thin);
  assert.equal(crowd(thick), 2);
  const corners: number = thin.positions.length / 3;
  assert.equal(thick.positions.length, 6 * corners);
  assert.equal(thick.indices!.length, thin.indices!.length);
  assert.deepEqual(thick.normals!.slice(3 * corners), thin.normals);
  for (let i: number = 0; i < corners; ++i) {
    const step: number[] = [0, 1, 2].map((axis: number): number =>
      thick.positions[3 * (corners + i) + axis]! - thin.positions[3 * i + axis]!);
    assert.ok(Math.abs(AutoMovieGeometryMath.hypot(step[0]!, step[1]!, step[2]!) - RADIUS) < 1e-9);
    // The back is on the side of the head.
    assert.ok(step[0]! < 0);
  }
});

import type {
  IAutoMovieMesh,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareSkinJacobians } from "./prepareSkinJacobians";
import { prepareSkinMeshInto } from "./prepareSkinMeshInto";
import { prepareSkinNormals } from "./prepareSkinNormals";

const RINGS: number = 9;
const SIDES: number = 8;
const COUNT: number = RINGS * SIDES;

/** A pipe up the Y axis that hands over from one joint to the other at its middle. */
function pipe(method: "linear" | "dual-quaternion"): IAutoMovieMesh {
  const positions: number[] = [];
  const boneIndices: number[] = [];
  const weights: number[] = [];
  for (let ring: number = 0; ring < RINGS; ++ring)
    for (let side: number = 0; side < SIDES; ++side) {
      const angle: number = (2 * Math.PI * side) / SIDES;
      positions.push(0.1 * Math.sin(angle), 0.1 * ring, 0.1 * Math.cos(angle));
      const upper: number = Math.min(1, Math.max(0, (ring - 2) / 4));
      boneIndices.push(0, 1, 0, 0);
      weights.push(1 - upper, upper, 0, 0);
    }
  const indices: number[] = [];
  for (let ring: number = 0; ring + 1 < RINGS; ++ring)
    for (let side: number = 0; side < SIDES; ++side) {
      const [a, b]: [number, number] = [ring * SIDES + side, ring * SIDES + ((side + 1) % SIDES)];
      indices.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
    }
  return {
    positions, indices, normals: null, uvs: null,
    skin: { method, joints: ["hips", "spine"], boneIndices, weights },
  } as IAutoMovieMesh;
}

function bones(flexion: number): IAutoMovieResolvedBone[] {
  const turn: IAutoMovieQuaternion = { x: Math.sin(flexion / 2), y: 0, z: 0, w: Math.cos(flexion / 2) };
  const still: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const place = (y: number): IAutoMovieVector3 => ({ x: 0, y, z: 0 });
  return [
    { bone: "hips", worldPosition: place(0), worldRotation: still, localRotation: still },
    { bone: "spine", worldPosition: place(0.4), worldRotation: turn, localRotation: turn },
  ] as IAutoMovieResolvedBone[];
}

/** Displacements that fold the rest pipe over itself at its middle. */
function folding(): Float64Array {
  const offsets: Float64Array = new Float64Array(3 * COUNT);
  for (let v: number = 3 * SIDES; v < 6 * SIDES; ++v) {
    offsets[3 * v + 1] = v < 4 * SIDES ? 0.13 : v < 5 * SIDES ? 0 : -0.12;
    offsets[3 * v + 2] = 0.03 * Math.sin(v);
  }
  return offsets;
}

/** Unit normals of a whole surface by the cross products of its faces. */
function shade(positions: ArrayLike<number>, indices: readonly number[]): number[][] {
  const sums: number[][] = Array.from({ length: COUNT }, (): number[] => [0, 0, 0]);
  const at = (v: number): number[] => [0, 1, 2].map((k): number => positions[3 * v + k]!);
  for (let t: number = 0; t < indices.length; t += 3) {
    const [a, b, c]: number[][] = [at(indices[t]!), at(indices[t + 1]!), at(indices[t + 2]!)];
    const [p, q]: number[][] = [b!.map((x, k): number => x - a![k]!), c!.map((x, k): number => x - a![k]!)];
    const face: number[] = [0, 1, 2].map((k): number =>
      p![(k + 1) % 3]! * q![(k + 2) % 3]! - p![(k + 2) % 3]! * q![(k + 1) % 3]!);
    for (let k: number = t; k < t + 3; ++k) face.forEach((x, d): void => { sums[indices[k]!]![d]! += x; });
  }
  return sums.map(unit);
}

function unit(v: readonly number[]): number[] {
  const length: number = Math.hypot(...v);
  return v.map((x): number => x / length);
}

describe("rest normals of a corrected skin", (): void => {
  test.each(["linear", "dual-quaternion"] as const)(
    "the joints of %s blending turn them into the normals of the posed surface",
    (method): void => {
      const mesh: IAutoMovieMesh = pipe(method);
      const rest: IAutoMovieResolvedBone[] = bones(0);
      const listed: Int32Array = Int32Array.from({ length: 5 * SIDES }, (_, i): number => 2 * SIDES + i);
      const read: ReturnType<typeof prepareSkinNormals> = prepareSkinNormals(mesh, listed, rest);
      const offsets: Float64Array = folding();
      for (const flexion of [0, 0.4, 2.1]) {
        const posed: IAutoMovieResolvedBone[] = bones(flexion);
        const out: Float64Array = new Float64Array(3 * COUNT).fill(7);
        read(posed, offsets, out);
        const surface: Float64Array = prepareSkinMeshInto(mesh, rest)(
          posed, new Float64Array(3 * COUNT), undefined, undefined, undefined, offsets,
        );
        const expected: number[][] = shade(surface, mesh.indices!);
        const turns: Float64Array =
          prepareSkinJacobians(mesh, rest)(posed, listed, new Float64Array(9 * listed.length));
        listed.forEach((v, i): void => {
          const normal: number[] = [0, 1, 2].map((k): number => out[3 * v + k]!);
          assert.ok(Math.abs(Math.hypot(...normal) - 1) < 1e-12);
          const drawn: number[] = unit([0, 1, 2].map((row): number =>
            normal.reduce((sum, x, k): number => sum + turns[9 * i + 3 * row + k]! * x, 0)));
          drawn.forEach((x, k): void =>
            assert.ok(Math.abs(x - expected[v]![k]!) < 1e-9, `vertex ${v} at ${flexion}`));
        });
        // Every other vertex keeps what the caller gave.
        for (let v: number = 0; v < COUNT; ++v)
          if (!listed.includes(v)) assert.equal(out[3 * v], 7);
      }
    },
  );

  test("a mesh without indices reads consecutive vertices, and a flat face shades nothing", (): void => {
    const mesh: IAutoMovieMesh = {
      ...pipe("linear"), indices: null,
      positions: [0, 0, 0, 1, 0, 0, 0, 0, -1, 2, 0, 0, 2, 0, 0, 2, 0, 0],
      skin: { method: "linear", joints: ["hips"], boneIndices: new Array(24).fill(0),
        weights: Array.from({ length: 24 }, (_, i): number => (i % 4 === 0 ? 1 : 0)) },
    } as IAutoMovieMesh;
    const out: Float64Array = new Float64Array(18);
    const [hips]: IAutoMovieResolvedBone[] = bones(0);
    prepareSkinNormals(mesh, Int32Array.of(0, 1, 2, 3, 4, 5), [hips!])([hips!], new Float64Array(18), out);
    assert.deepEqual(Array.from(out, (x): number => x + 0), [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  });
});

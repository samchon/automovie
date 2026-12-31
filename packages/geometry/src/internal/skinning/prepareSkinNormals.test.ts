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
    skin: { method, joints: ["chassis", "mast"], boneIndices, weights },
  } as IAutoMovieMesh;
}

function bones(flexion: number): IAutoMovieResolvedBone[] {
  const turn: IAutoMovieQuaternion = { x: Math.sin(flexion / 2), y: 0, z: 0, w: Math.cos(flexion / 2) };
  const still: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const place = (y: number): IAutoMovieVector3 => ({ x: 0, y, z: 0 });
  return [
    { bone: "chassis", worldPosition: place(0), worldRotation: still, localRotation: still },
    { bone: "mast", worldPosition: place(0.4), worldRotation: turn, localRotation: turn },
  ] as IAutoMovieResolvedBone[];
}

/** The pipe cut open along its first side, whose second copies stand last. */
function seam(whole: IAutoMovieMesh): { mesh: IAutoMovieMesh; sources: number[] } {
  const sources: number[] = [
    ...Array.from({ length: COUNT }, (_, v): number => v),
    ...Array.from({ length: RINGS }, (_, ring): number => ring * SIDES),
  ];
  const gather = (values: ArrayLike<number>, stride: number): number[] =>
    sources.flatMap((v): number[] => Array.from({ length: stride }, (_, k): number => values[stride * v + k]!));
  // The faces of the last side reach the first side through the copies.
  const indices: number[] = Array.from(whole.indices!, (v, i): number =>
    Math.floor(i / 6) % SIDES === SIDES - 1 && v % SIDES === 0 ? COUNT + v / SIDES : v);
  return { sources, mesh: {
    ...whole, indices, positions: gather(whole.positions, 3), normals: gather(whole.normals!, 3),
    skin: { ...whole.skin!, boneIndices: gather(whole.skin!.boneIndices as number[], 4), weights: gather(whole.skin!.weights as number[], 4) },
  } };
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
function shade(positions: ArrayLike<number>, indices: ArrayLike<number>): number[][] {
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

describe("what the folds add to the normals of a skin", (): void => {
  test.each(["linear", "dual-quaternion"] as const)(
    "the joints of %s blending turn it into the change of the normals of the posed surface",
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
          posed, new Float64Array(3 * COUNT), undefined, undefined, offsets,
        );
        const expected: number[][] = shade(surface, mesh.indices!);
        const plain: number[][] = shade(
          prepareSkinMeshInto(mesh, rest)(posed, new Float64Array(3 * COUNT)),
          mesh.indices!,
        );
        const turns: Float64Array =
          prepareSkinJacobians(mesh, rest)(posed, listed, new Float64Array(9 * listed.length));
        listed.forEach((v, i): void => {
          const added: number[] = [0, 1, 2].map((k): number => out[3 * v + k]!);
          const drawn: number[] = [0, 1, 2].map((row): number =>
            added.reduce((sum, x, k): number => sum + turns[9 * i + 3 * row + k]! * x, plain[v]![row]!));
          drawn.forEach((x, k): void =>
            assert.ok(Math.abs(x - expected[v]![k]!) < 1e-9, `vertex ${v} at ${flexion}`));
        });
        // Every other vertex keeps what the caller gave.
        for (let v: number = 0; v < COUNT; ++v)
          if (!listed.includes(v)) assert.equal(out[3 * v], 7);
      }
    },
  );

  test.each(["linear", "dual-quaternion"] as const)(
    "a texture seam leaves no trace in a surface bent by %s blending",
    (method): void => {
      const whole: IAutoMovieMesh = pipe(method);
      whole.normals = shade(whole.positions, whole.indices!).flat();
      const { mesh, sources } = seam(whole);
      const all = (n: number): Int32Array => Int32Array.from({ length: n }, (_, v): number => v);
      const offsets: Float64Array = folding();
      const spread: Float64Array =
        Float64Array.from(sources.flatMap((v): number[] => [0, 1, 2].map((k): number => offsets[3 * v + k]!)));
      const posed: IAutoMovieResolvedBone[] = bones(2.1);
      const expected: Float64Array = new Float64Array(3 * COUNT);
      prepareSkinNormals(whole, all(COUNT), bones(0))(posed, offsets, expected);
      const near = (out: Float64Array, v: number): boolean =>
        [0, 1, 2].every((k): boolean => Math.abs(out[3 * v + k]! - expected[3 * sources[v]! + k]!) < 1e-9);

      const joined: Float64Array = new Float64Array(3 * sources.length);
      prepareSkinNormals(mesh, all(sources.length), bones(0))(posed, spread, joined);
      sources.forEach((_, v): void => assert.ok(near(joined, v), `vertex ${v}`));

      // One listed copy still reads the faces of the copy that is not listed.
      const single: Float64Array = new Float64Array(3 * sources.length);
      prepareSkinNormals(mesh, all(COUNT), bones(0))(posed, spread, single);
      for (let v: number = 0; v < COUNT; ++v) assert.ok(near(single, v), `vertex ${v}`);
      assert.ok(single.subarray(3 * COUNT).every((x): boolean => x === 0));

      // Copies whose rest normals differ are an edge, and each keeps its own faces.
      const split: number[] = Array.from(mesh.normals!);
      for (let v: number = COUNT; v < sources.length; ++v) split.splice(3 * v, 3, 0, 1, 0);
      const parted: Float64Array = new Float64Array(3 * sources.length);
      prepareSkinNormals({ ...mesh, normals: split }, all(sources.length), bones(0))(posed, spread, parted);
      assert.ok(!near(parted, COUNT + 4) && !near(parted, sources[COUNT + 4]!));
    },
  );

  test.each(["linear", "dual-quaternion"] as const)(
    "a vertex, an edge and the whole surface under %s blending add the same bits at the vertices that they share",
    (method): void => {
      const mesh: IAutoMovieMesh = pipe(method);
      const posed: IAutoMovieResolvedBone[] = bones(2.1);
      const offsets: Float64Array = folding();
      const add = (listed: readonly number[]): Float64Array => {
        const out: Float64Array = new Float64Array(3 * COUNT).fill(7);
        prepareSkinNormals(mesh, Int32Array.from(listed), bones(0))(posed, offsets, out);
        return out;
      };
      const whole: Float64Array = add(Array.from({ length: COUNT }, (_, v): number => v));
      const middle: number = 4 * SIDES + 1;
      // The faces come in the order of the buffer, whichever way the vertices are listed.
      for (const listed of [[middle], [middle, middle + SIDES], [middle + SIDES, middle]]) {
        const out: Float64Array = add(listed);
        for (let i: number = 0; i < out.length; ++i)
          assert.ok(Object.is(out[i], listed.includes(Math.floor(i / 3)) ? whole[i] : 7), `${listed}: ${i}`);
        assert.ok(Math.hypot(...out.subarray(3 * middle, 3 * middle + 3)) > 1e-3);
      }
    },
  );

  test("nothing is added where nothing is displaced", (): void => {
    const mesh: IAutoMovieMesh = pipe("dual-quaternion");
    const all: Int32Array = Int32Array.from({ length: COUNT }, (_, v): number => v);
    const offsets: Float64Array = new Float64Array(3 * COUNT);
    offsets[3 * 4 * SIDES + 2] = 0.05;
    const out: Float64Array = new Float64Array(3 * COUNT);
    prepareSkinNormals(mesh, all, bones(0))(bones(1.2), offsets, out);
    const added = (v: number): number => Math.hypot(...out.subarray(3 * v, 3 * v + 3));
    // At the centre of a complete fan the face cross products sum to the
    // boundary area vector. Only the neighbours' boundaries moved.
    assert.ok(added(4 * SIDES) < 1e-12);
    assert.ok(added(4 * SIDES + 1) > 0.1);
    for (let v: number = 0; v < COUNT; ++v)
      if (v < 3 * SIDES || v >= 6 * SIDES) assert.equal(added(v), 0, `vertex ${v}`);
  });

  test("a nearly collapsed blend tells how far a unit normal stays short, and nothing after it", (): void => {
    const degree: number = Math.PI / 180;
    // The pivot is the origin, so both joints only turn there, here by 179.9 degrees about +Z.
    const pivot = (angle: number): IAutoMovieResolvedBone[] => bones(0).map((one, i) => {
      const turn: IAutoMovieQuaternion = i === 0
        ? one.worldRotation
        : { x: 0, y: 0, z: Math.sin(angle / 2), w: Math.cos(angle / 2) };
      return { ...one, worldPosition: { x: 0, y: 0, z: 0 }, worldRotation: turn, localRotation: turn };
    });
    const mesh: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 0, 1], indices: [0, 1, 2], normals: null, uvs: null,
      skin: {
        method: "linear", influences: 2, joints: ["chassis", "mast"],
        boneIndices: [0, 1, 0, 1, 0, 1], weights: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5],
      },
    };
    const read = prepareSkinNormals(mesh, Int32Array.of(0, 1, 2), pivot(0));
    // The mean of both turns shrinks the plane across the axis by this scale and leaves the axis alone.
    const scale: number = Math.sin(0.05 * degree);
    // The third corner moves so that the posed face leans by half a right angle.
    const offsets: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 0, 1 / scale, 0);
    const dulled: number = read(pivot(179.9 * degree), offsets, new Float64Array(9));
    // The unit normal changes by 1 - 1 / sqrt(2) across the axis and by 1 / sqrt(2) along it.
    const damping: number = Math.sin(0.25 * degree) ** 2 / 4;
    const expected: number = Math.hypot(
      (1 - Math.SQRT1_2) * damping / (scale * scale + damping),
      Math.SQRT1_2 * damping / (1 + damping),
    );
    assert.ok(Math.abs(dulled - expected) < 1e-9, `${dulled} instead of ${expected}`);
    const small: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0.2, 0);
    for (const angle of [90, 0]) assert.equal(read(pivot(angle * degree), small, new Float64Array(9)), 0);
  });

  test.each(["linear", "dual-quaternion"] as const)(
    "a pose under %s blending adds the same after any other pose and other displacements",
    (method): void => {
      const mesh: IAutoMovieMesh = pipe(method);
      const all: Int32Array = Int32Array.from({ length: COUNT }, (_, v): number => v);
      const read = prepareSkinNormals(mesh, all, bones(0));
      const maps = prepareSkinJacobians(mesh, bones(0));
      for (const [flexion, offsets] of [
        [2.1, folding()], [0, new Float64Array(3 * COUNT)], [0.4, folding()], [2.1, folding()],
      ] as const) {
        const posed: IAutoMovieResolvedBone[] = bones(flexion);
        const [own, fresh] = [new Float64Array(3 * COUNT), new Float64Array(3 * COUNT)];
        assert.equal(read(posed, offsets, own), prepareSkinNormals(mesh, all, bones(0))(posed, offsets, fresh));
        assert.deepEqual(own, fresh);
        assert.deepEqual(
          maps(posed, all, new Float64Array(9 * COUNT)),
          prepareSkinJacobians(mesh, bones(0))(posed, all, new Float64Array(9 * COUNT)),
        );
      }
    },
  );

  test("a mesh without indices reads consecutive vertices, and a flat face adds nothing", (): void => {
    const mesh: IAutoMovieMesh = {
      ...pipe("linear"), indices: null,
      positions: [0, 0, 0, 1, 0, 0, 0, 0, -1, 2, 0, 0, 2, 0, 0, 2, 0, 0],
      skin: { method: "linear", joints: ["chassis"], boneIndices: new Array(24).fill(0),
        weights: Array.from({ length: 24 }, (_, i): number => (i % 4 === 0 ? 1 : 0)) },
    } as IAutoMovieMesh;
    const out: Float64Array = new Float64Array(18);
    const [chassis]: IAutoMovieResolvedBone[] = bones(0);
    // The third corner rises, and the level face leans by half a right angle.
    const offsets: Float64Array = new Float64Array(18);
    offsets[7] = 1;
    prepareSkinNormals(mesh, Int32Array.of(0, 1, 2, 3, 4, 5), [chassis!])([chassis!], offsets, out);
    const face: readonly number[] = [0, Math.SQRT1_2 - 1, Math.SQRT1_2];
    out.forEach((x, i): void =>
      assert.ok(Math.abs(x - (i < 9 ? face[i % 3]! : 0)) < 1e-12, `component ${i}`));
  });

  test.each(["linear", "dual-quaternion"] as const)(
    "a changed pose matches a full rebuild at every listed and untouched vertex under %s blending",
    (method): void => {
      const mesh: IAutoMovieMesh = pipe(method);
      const all: Int32Array = Int32Array.from({ length: COUNT }, (_, v): number => v);
      const offsets: Float64Array = folding();
      const middle: number = 4 * SIDES + 1;
      const subsets: readonly (readonly number[])[] = [
        [middle],
        [middle, middle + SIDES],
        [middle + SIDES, middle],
        Array.from({ length: COUNT }, (_, v): number => v),
      ];
      for (const flexion of [0, 0.4, 2.1]) {
        const posed: IAutoMovieResolvedBone[] = bones(flexion);
        const whole: Float64Array = new Float64Array(3 * COUNT);
        prepareSkinNormals(mesh, all, bones(0))(posed, offsets, whole);
        for (const listed of subsets) {
          const out: Float64Array = new Float64Array(3 * COUNT).fill(7);
          prepareSkinNormals(mesh, Int32Array.from(listed), bones(0))(posed, offsets, out);
          for (let i: number = 0; i < out.length; ++i) {
            if (listed.includes(Math.floor(i / 3)))
              assert.ok(Object.is(out[i], whole[i]), `${method} ${flexion} ${listed.length}: ${i}`);
            else assert.equal(out[i], 7);
          }
        }
      }
    },
  );

  test.each(["linear", "dual-quaternion"] as const)(
    "mirrored texture coordinates do not split smooth copies at a seam under %s blending",
    (method): void => {
      const whole: IAutoMovieMesh = pipe(method);
      whole.normals = shade(whole.positions, whole.indices!).flat();
      const { mesh, sources } = seam(whole);
      const uvs: number[] = new Array<number>(2 * sources.length).fill(0);
      sources.forEach((v, i): void => {
        uvs[2 * i] = i >= COUNT ? -0.25 * v : 0.25 * v;
        uvs[2 * i + 1] = 0.125 * v;
      });
      const all = (n: number): Int32Array => Int32Array.from({ length: n }, (_, v): number => v);
      const offsets: Float64Array = folding();
      const spread: Float64Array = Float64Array.from(
        sources.flatMap((v): number[] => [0, 1, 2].map((k): number => offsets[3 * v + k]!)),
      );
      const posed: IAutoMovieResolvedBone[] = bones(2.1);
      const expected: Float64Array = new Float64Array(3 * COUNT);
      prepareSkinNormals(whole, all(COUNT), bones(0))(posed, offsets, expected);
      const joined: Float64Array = new Float64Array(3 * sources.length);
      prepareSkinNormals({ ...mesh, uvs }, all(sources.length), bones(0))(posed, spread, joined);
      for (let v: number = 0; v < sources.length; ++v)
        for (let k: number = 0; k < 3; ++k)
          assert.ok(Math.abs(joined[3 * v + k]! - expected[3 * sources[v]! + k]!) < 1e-9,
            `${method} vertex ${v} component ${k}`);
    },
  );
});

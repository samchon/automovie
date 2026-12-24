import assert from "node:assert/strict";
import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieMesh,
  IAutoMovieSignedMeshQueryHit,
} from "@automovie/interface";
import { test } from "vitest";

import { fitHumanTongueContact } from "./fitHumanTongueContact";
import { prepareHumanSkinTargetShape } from "./prepareHumanSkinTargetShape";

/** A blade with material ahead of the contact landmark and a planar wall. */
function blade(wall: number, notes?: IAutoMovieConstructionDiagnostic[]): Float64Array {
  const tongue: IAutoMovieMesh = {
    positions: [0, 0, 0, 0.01, 0, 0, 0.015, 0, 0, 0.01, 0, 0.001],
    normals: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
    indices: [0, 3, 1, 1, 3, 2], uvs: null, skin: null,
  };
  const posed: Float64Array = Float64Array.from(tongue.positions);
  fitHumanTongueContact({
    tongue, name: "contact", original: undefined, carried: posed.slice(),
    teeth: undefined, tip: true, posed, vertices: [0, 1, 2, 3],
    matrices: Float64Array.from({ length: 36 }, (_: unknown, i: number): number =>
      Number(i % 9 === 0 || i % 9 === 4 || i % 9 === 8)),
    point: [0.01, 0, 0], target: [0.02, 0.005, 0], radius: 0.01,
    shape: prepareHumanSkinTargetShape({
      positions: tongue.positions, indices: tongue.indices!, normals: tongue.normals!,
    }),
    query: (p: readonly number[]): IAutoMovieSignedMeshQueryHit => ({
      distance: Math.abs(wall - p[0]!), signedDistance: wall - p[0]!,
      normal: [-1, 0, 0], point: [wall, p[1]!, p[2]!], triangle: 0,
      feature: "face", boundary: false,
    }),
  }, notes);
  return posed;
}

test("the forward blade does not reverse at the contact landmark", (): void => {
  const points: Float64Array = blade(0.04);
  assert.ok(points[6]! > points[3]!);
});

test("the advance stops when the entire translated column is outside", (): void => {
  const points: Float64Array = blade(0.018);
  for (let i: number = 0; i < points.length; i += 3)
    assert.ok(points[i]! < 0.018);
  assert.ok(points[6]! > points[3]!);
});

test("zero-alloc isAdmissible fast path and unchanged-vertex skip match query bit-for-bit", (): void => {
  const wall: number = 0.018;
  const tongue: IAutoMovieMesh = {
    positions: [0, 0, 0, 0.01, 0, 0, 0.015, 0, 0, 0.01, 0, 0.001],
    normals: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
    indices: [0, 3, 1, 1, 3, 2],
    uvs: null,
    skin: null,
  };
  const matrices: Float64Array = Float64Array.from(
    { length: 36 },
    (_: unknown, i: number): number =>
      Number(i % 9 === 0 || i % 9 === 4 || i % 9 === 8),
  );
  const shape: ReturnType<typeof prepareHumanSkinTargetShape> =
    prepareHumanSkinTargetShape({
    positions: tongue.positions,
    indices: tongue.indices!,
    normals: tongue.normals!,
  });
  const query: (p: readonly number[]) => IAutoMovieSignedMeshQueryHit = (
    p: readonly number[],
  ): IAutoMovieSignedMeshQueryHit => ({
    distance: Math.abs(wall - p[0]!),
    signedDistance: wall - p[0]!,
    normal: [-1, 0, 0],
    point: [wall, p[1]!, p[2]!],
    triangle: 0,
    feature: "face",
    boundary: false,
  });
  const posedRef: Float64Array = Float64Array.from(tongue.positions);
  const targetRef: ReturnType<typeof fitHumanTongueContact> =
    fitHumanTongueContact({
    tongue,
    name: "contact",
    original: undefined,
    carried: posedRef.slice(),
    teeth: undefined,
    tip: true,
    posed: posedRef,
    vertices: [0, 1, 2, 3],
    matrices,
    point: [0.01, 0, 0],
    target: [0.02, 0.005, 0],
    radius: 0.01,
    shape,
    query,
  });

  let fastCalls: number = 0;
  let queryCalls: number = 0;
  const lateralProbes: number[] = [];
  const posedFast: Float64Array = Float64Array.from(tongue.positions);
  const targetFast: ReturnType<typeof fitHumanTongueContact> =
    fitHumanTongueContact({
    tongue,
    name: "contact",
    original: undefined,
    carried: posedFast.slice(),
    teeth: undefined,
    tip: true,
    posed: posedFast,
    vertices: [0, 1, 2, 3],
    matrices,
    point: [0.01, 0, 0],
    target: [0.02, 0.005, 0],
    radius: 0.01,
    shape,
    query: (p: readonly number[]): IAutoMovieSignedMeshQueryHit => {
      ++queryCalls;
      return query(p);
    },
    isAdmissible: (
      px: number,
      _py: number,
      _pz: number,
      clearance: number,
    ): boolean => {
      ++fastCalls;
      if (_pz > 0 && px > 0.014) lateralProbes.push(px);
      return wall - px >= clearance;
    },
  });
  assert.equal(queryCalls, 0);
  // Vertex 2 already limits advance below one half. The final, lateral
  // vertex needs its proposed position, horizontal check and one midpoint.
  assert.equal(lateralProbes.length, 3);
  assert.ok(lateralProbes[2]! < wall);
  assert.ok(posedFast[9]! < 0.014);
  assert.deepEqual(Array.from(posedFast), Array.from(posedRef));
  assert.deepEqual(Array.from(targetFast.positions), Array.from(targetRef.positions));
  assert.deepEqual(Array.from(targetFast.normals ?? []), Array.from(targetRef.normals ?? []));
});

test("work-count guard: non-obstructed tongue contact checks admissibility once per vertex with zero fallback query calls", (): void => {
  function countNonObstructed(extraVertices: number): {
    fastCalls: number;
    queryCalls: number;
    vertexCount: number;
  } {
    const positions: number[] = [0, 0, 0, 0.01, 0, 0, 0.015, 0, 0, 0.01, 0, 0.001];
    const normals: number[] = [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0];
    const indices: number[] = [0, 3, 1, 1, 3, 2];
    for (let k: number = 0; k < extraVertices; ++k) {
      positions.push(0.002 + k * 0.001, 0, 0.002);
      normals.push(0, 1, 0);
    }
    const vertexCount: number = positions.length / 3;
    const tongue: IAutoMovieMesh = {
      positions,
      normals,
      indices,
      uvs: null,
      skin: null,
    };
    const posed: Float64Array = Float64Array.from(positions);
    const matrices: Float64Array = Float64Array.from(
      { length: 9 * vertexCount },
      (_: unknown, i: number): number =>
        Number(i % 9 === 0 || i % 9 === 4 || i % 9 === 8),
    );
    const vertices: number[] = Array.from(
      { length: vertexCount },
      (_: unknown, i: number): number => i,
    );
    let fastCalls: number = 0;
    let queryCalls: number = 0;
    fitHumanTongueContact({
      tongue,
      name: "contact",
      original: undefined,
      carried: posed.slice(),
      teeth: undefined,
      tip: true,
      posed,
      vertices,
      matrices,
      point: [0.01, 0, 0],
      target: [0.02, 0.005, 0],
      radius: 0.01,
      shape: prepareHumanSkinTargetShape({
        positions,
        indices,
        normals,
      }),
      query: (p: readonly number[]): IAutoMovieSignedMeshQueryHit => {
        ++queryCalls;
        return {
          distance: Math.abs(0.04 - p[0]!),
          signedDistance: 0.04 - p[0]!,
          normal: [-1, 0, 0],
          point: [0.04, p[1]!, p[2]!],
          triangle: 0,
          feature: "face",
          boundary: false,
        };
      },
      isAdmissible: (
        px: number,
        _py: number,
        _pz: number,
        clearance: number,
      ): boolean => {
        ++fastCalls;
        return 0.04 - px >= clearance;
      },
    });
    return { fastCalls, queryCalls, vertexCount };
  }

  const base: { fastCalls: number; queryCalls: number; vertexCount: number } =
    countNonObstructed(0);
  const doubled: { fastCalls: number; queryCalls: number; vertexCount: number } =
    countNonObstructed(4);
  assert.equal(base.queryCalls, 0);
  assert.equal(doubled.queryCalls, 0);
  assert.equal(base.fastCalls, base.vertexCount);
  assert.equal(doubled.fastCalls, doubled.vertexCount);
});

test("cached Cramer 3x3 inverse matches non-identity matrices and keeps the shift under a singular one", (): void => {
  const tongue: IAutoMovieMesh = {
    positions: [0, 0, 0, 0.01, 0, 0, 0.015, 0, 0, 0.01, 0, 0.001],
    normals: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
    indices: [0, 3, 1, 1, 3, 2],
    uvs: null,
    skin: null,
  };
  const shape: ReturnType<typeof prepareHumanSkinTargetShape> =
    prepareHumanSkinTargetShape({
      positions: tongue.positions,
      indices: tongue.indices!,
      normals: tongue.normals!,
    });
  // Invertible non-identity 3x3 row-major matrix repeated per vertex:
  // [[2, 0.25, -0.1], [0.15, 1.5, 0.2], [-0.05, 0.1, 1.25]]
  const rowMajor: readonly number[] = [
    2, 0.25, -0.1,
    0.15, 1.5, 0.2,
    -0.05, 0.1, 1.25,
  ];
  const matrices: Float64Array = new Float64Array(36);
  for (let v: number = 0; v < 4; ++v)
    for (let k: number = 0; k < 9; ++k) matrices[9 * v + k] = rowMajor[k]!;
  const posed: Float64Array = Float64Array.from(tongue.positions);
  const target: ReturnType<typeof fitHumanTongueContact> =
    fitHumanTongueContact({
      tongue,
      name: "contact",
      original: undefined,
      carried: posed.slice(),
      teeth: undefined,
      tip: true,
      posed,
      vertices: [0, 1, 2, 3],
      matrices,
      point: [0.01, 0, 0],
      target: [0.02, 0.005, 0],
      radius: 0.01,
      shape,
      query: (p: readonly number[]): IAutoMovieSignedMeshQueryHit => ({
        distance: Math.abs(0.04 - p[0]!),
        signedDistance: 0.04 - p[0]!,
        normal: [-1, 0, 0],
        point: [0.04, p[1]!, p[2]!],
        triangle: 0,
        feature: "face",
        boundary: false,
      }),
    });
  // Forward-multiply stored rest-frame shift by M and verify it reproduces `posed - rest`.
  for (let v: number = 0; v < 4; ++v) {
    const sx: number = target.positions[3 * v]!;
    const sy: number = target.positions[3 * v + 1]!;
    const sz: number = target.positions[3 * v + 2]!;
    const fx: number = rowMajor[0]! * sx + rowMajor[1]! * sy + rowMajor[2]! * sz;
    const fy: number = rowMajor[3]! * sx + rowMajor[4]! * sy + rowMajor[5]! * sz;
    const fz: number = rowMajor[6]! * sx + rowMajor[7]! * sy + rowMajor[8]! * sz;
    assert.ok(Math.abs(fx - (posed[3 * v]! - tongue.positions[3 * v]!)) <= 1e-12);
    assert.ok(Math.abs(fy - (posed[3 * v + 1]! - tongue.positions[3 * v + 1]!)) <= 1e-12);
    assert.ok(Math.abs(fz - (posed[3 * v + 2]! - tongue.positions[3 * v + 2]!)) <= 1e-12);
  }
  // A singular matrix leaves vertex 1 its shift, names it and moves the others.
  const singular: Float64Array = matrices.slice();
  singular.fill(0, 9, 18);
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const kept: ReturnType<typeof fitHumanTongueContact> =
    fitHumanTongueContact({
      tongue,
      name: "contact",
      original: undefined,
      carried: Float64Array.from(tongue.positions),
      teeth: undefined,
      tip: true,
      posed: Float64Array.from(tongue.positions),
      vertices: [0, 1, 2, 3],
      matrices: singular,
      point: [0.01, 0, 0],
      target: [0.02, 0.005, 0],
      radius: 0.01,
      shape,
      query: (p: readonly number[]): IAutoMovieSignedMeshQueryHit => ({
        distance: Math.abs(0.04 - p[0]!),
        signedDistance: 0.04 - p[0]!,
        normal: [-1, 0, 0],
        point: [0.04, p[1]!, p[2]!],
        triangle: 0,
        feature: "face",
        boundary: false,
      }),
    }, notes);
  assert.deepEqual(Array.from(kept.positions.slice(3, 6)), [0, 0, 0]);
  for (const v of [0, 2, 3])
    assert.deepEqual(
      Array.from(kept.positions.slice(3 * v, 3 * v + 3)),
      Array.from(target.positions.slice(3 * v, 3 * v + 3)),
    );
  assert.deepEqual(notes.map(({ contract }) => contract), ["the skin of the tongue can be turned back to rest"]);
  assert.match(notes[0]!.detail, /1 of the 4 vertices/);
});

test("a blade that starts in the tissue still advances and is named", (): void => {
  // Only the vertex at 15 mm starts within the tissue ahead of 14 mm.
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const points: Float64Array = blade(0.014, notes);
  assert.deepEqual(notes.map(({ contract }) => contract), ["the tongue starts in the air"]);
  assert.match(notes[0]!.detail, /1 of the 4 vertices/);
  assert.ok(points[3]! > 0.01 && points[3]! < 0.014);
  assert.ok(points[6]! > 0.015);
  const free: IAutoMovieConstructionDiagnostic[] = [];
  blade(0.018, free);
  assert.deepEqual(free, []);
});

import type {
  IAutoMovieSubdivisionCage,
  IAutoMovieSubdivisionCrease,
  IAutoMovieSubdivisionLevel,
  IAutoMovieSubdivisionTopology,
} from "@automovie/interface";

import { admitUvs } from "./admitUvs";
import { buildSubdivisionTopology } from "./buildSubdivisionTopology";

export function admitSubdivisionCage(
  cage: IAutoMovieSubdivisionCage,
): IAutoMovieSubdivisionLevel {
  const positions: number[] = cage.positions.slice();
  if (positions.length === 0 || positions.length % 3 !== 0)
    throw new Error(
      "subdivision cage positions must hold x, y, z for at least one vertex",
    );
  const vertexCount: number = positions.length / 3;
  if (cage.faces.length === 0)
    throw new Error("subdivision cage needs at least one face");
  const faceOffsets: number[] = [0];
  const faceVertices: number[] = [];
  for (const [f, face] of cage.faces.entries()) {
    if (face.length < 3)
      throw new Error(
        `subdivision cage face ${f} needs at least three corners`,
      );
    for (const [k, v] of face.entries()) {
      if (v < 0 || v >= vertexCount)
        throw new Error(
          `subdivision cage face ${f} corner ${k} must index a cage vertex`,
        );
      if (face.indexOf(v) !== k)
        throw new Error(`subdivision cage face ${f} repeats vertex ${v}`);
      faceVertices.push(v);
    }
    faceOffsets.push(faceVertices.length);
  }

  function key(a: number, b: number): number {
    return Math.min(a, b) * vertexCount + Math.max(a, b);
  }
  const sharpness: Map<number, number> = new Map<number, number>();
  for (const [i, crease] of (cage.creases ?? []).entries()) {
    if (
      crease.from < 0 ||
      crease.from >= vertexCount ||
      crease.to < 0 ||
      crease.to >= vertexCount ||
      crease.from === crease.to
    )
      throw new Error(
        `subdivision cage crease ${i} must join two cage vertices`,
      );
    if (
      !(
        crease.sharpness === Infinity ||
        (Number.isFinite(crease.sharpness) &&
          crease.sharpness >= 0 &&
          crease.sharpness <= 10)
      )
    )
      throw new Error(
        `subdivision cage crease ${i} sharpness must be from 0 to 10 or Infinity`,
      );
    const edge: number = key(crease.from, crease.to);
    if (sharpness.has(edge))
      throw new Error(
        `subdivision cage crease ${i} repeats edge ${crease.from}-${crease.to}`,
      );
    // OpenSubdiv Sdc::Crease represents infinite sharpness as 10.0f.
    sharpness.set(edge, Math.min(10, crease.sharpness));
  }
  const topology: IAutoMovieSubdivisionTopology = buildSubdivisionTopology(
    vertexCount,
    faceOffsets,
    faceVertices,
    (a: number, b: number): number => sharpness.get(key(a, b)) ?? 0,
  );
  const edges: Set<number> = new Set<number>();
  for (let e: number = 0; e < topology.edgeSharpness.length; ++e)
    edges.add(
      key(topology.edgeVertices[e * 2]!, topology.edgeVertices[e * 2 + 1]!),
    );
  (cage.creases ?? []).forEach(
    (crease: IAutoMovieSubdivisionCrease, i: number): void => {
      if (!edges.has(key(crease.from, crease.to)))
        throw new Error(
          `subdivision cage crease ${i} names no cage edge ${crease.from}-${crease.to}`,
        );
    },
  );

  const parameterFaces: number[] = [];
  const parameterCorners: number[] = [];
  const parameterU: number[] = [];
  const parameterV: number[] = [];
  cage.faces.forEach((face: readonly number[], f: number): void => {
    face.forEach((_v: number, k: number): void => {
      parameterFaces.push(f);
      parameterCorners.push(face.length === 4 ? -1 : k);
      parameterU.push(face.length === 4 ? [0, 1, 1, 0][k]! : 0);
      parameterV.push(face.length === 4 ? [0, 0, 1, 1][k]! : 0);
    });
  });
  return {
    topology,
    positions,
    ...admitUvs(cage, faceVertices),
    cage: true,
    parameterFaces,
    parameterCorners,
    parameterU,
    parameterV,
  };
}

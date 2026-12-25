import type {
  IAutoMovieSubdivisionCage,
  IAutoMovieSubdivisionCrease,
  IAutoMovieSubdivisionLevel,
  IAutoMovieSubdivisionTopology,
} from "@automovie/interface";

import { admitUvs } from "./admitUvs";
import { buildSubdivisionTopology } from "./buildSubdivisionTopology";

/**
 * @reference [OpenSubdiv](https://github.com/PixarAnimationStudios/OpenSubdiv): the
 * value of an endless sharpness
 */
export function admitSubdivisionCage(
  cage: IAutoMovieSubdivisionCage,
): IAutoMovieSubdivisionLevel {
  const positions: number[] = cage.positions.slice();
  if (positions.length === 0 || positions.length % 3 !== 0)
    throw new Error(
      "subdivision cage positions must hold x, y, z for at least one vertex",
    );
  const vertexCount: number = positions.length / 3;
  const faceCount: number = cage.faces.length;
  if (faceCount === 0)
    throw new Error("subdivision cage needs at least one face");
  let totalCorners: number = 0;
  for (let f: number = 0; f < faceCount; ++f) {
    const face: readonly number[] = cage.faces[f]!;
    if (face.length < 3)
      throw new Error(
        `subdivision cage face ${f} needs at least three corners`,
      );
    totalCorners += face.length;
  }
  const faceOffsets: number[] = new Array<number>(faceCount + 1);
  const faceVertices: number[] = new Array<number>(totalCorners);
  faceOffsets[0] = 0;
  let cornerCursor: number = 0;
  for (let f: number = 0; f < faceCount; ++f) {
    const face: readonly number[] = cage.faces[f]!;
    const size: number = face.length;
    for (let k: number = 0; k < size; ++k) {
      const v: number = face[k]!;
      if (v < 0 || v >= vertexCount)
        throw new Error(
          `subdivision cage face ${f} corner ${k} must index a cage vertex`,
        );
      for (let prev: number = 0; prev < k; ++prev)
        if (face[prev] === v)
          throw new Error(`subdivision cage face ${f} repeats vertex ${v}`);
      faceVertices[cornerCursor++] = v;
    }
    faceOffsets[f + 1] = cornerCursor;
  }

  function key(a: number, b: number): number {
    return (a < b ? a : b) * vertexCount + (a < b ? b : a);
  }
  const creases: readonly IAutoMovieSubdivisionCrease[] = cage.creases ?? [];
  const sharpness: Map<number, number> | null =
    creases.length > 0 ? new Map<number, number>() : null;
  if (sharpness !== null) {
    for (let i: number = 0; i < creases.length; ++i) {
      const crease: IAutoMovieSubdivisionCrease = creases[i]!;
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
        crease.sharpness !== Infinity &&
        (crease.sharpness < 0 || crease.sharpness > 10)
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
  }
  const topology: IAutoMovieSubdivisionTopology = buildSubdivisionTopology(
    vertexCount,
    faceOffsets,
    faceVertices,
    sharpness === null
      ? (): number => 0
      : (a: number, b: number): number => sharpness.get(key(a, b)) ?? 0,
  );
  if (creases.length > 0) {
    const edges: Set<number> = new Set<number>();
    for (let e: number = 0; e < topology.edgeSharpness.length; ++e)
      edges.add(
        key(topology.edgeVertices[e * 2]!, topology.edgeVertices[e * 2 + 1]!),
      );
    for (let i: number = 0; i < creases.length; ++i) {
      const crease: IAutoMovieSubdivisionCrease = creases[i]!;
      if (!edges.has(key(crease.from, crease.to)))
        throw new Error(
          `subdivision cage crease ${i} names no cage edge ${crease.from}-${crease.to}`,
        );
    }
  }

  const parameterFaces: number[] = new Array<number>(totalCorners);
  const parameterCorners: number[] = new Array<number>(totalCorners);
  const parameterU: number[] = new Array<number>(totalCorners);
  const parameterV: number[] = new Array<number>(totalCorners);
  let outAt: number = 0;
  for (let f: number = 0; f < faceCount; ++f) {
    const size: number = cage.faces[f]!.length;
    if (size === 4) {
      parameterFaces[outAt] = f;
      parameterCorners[outAt] = -1;
      parameterU[outAt] = 0;
      parameterV[outAt] = 0;
      parameterFaces[outAt + 1] = f;
      parameterCorners[outAt + 1] = -1;
      parameterU[outAt + 1] = 1;
      parameterV[outAt + 1] = 0;
      parameterFaces[outAt + 2] = f;
      parameterCorners[outAt + 2] = -1;
      parameterU[outAt + 2] = 1;
      parameterV[outAt + 2] = 1;
      parameterFaces[outAt + 3] = f;
      parameterCorners[outAt + 3] = -1;
      parameterU[outAt + 3] = 0;
      parameterV[outAt + 3] = 1;
      outAt += 4;
    } else {
      for (let k: number = 0; k < size; ++k) {
        parameterFaces[outAt] = f;
        parameterCorners[outAt] = k;
        parameterU[outAt] = 0;
        parameterV[outAt] = 0;
        ++outAt;
      }
    }
  }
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

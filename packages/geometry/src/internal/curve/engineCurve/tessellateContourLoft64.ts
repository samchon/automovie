import {
  type AutoMovieVector3Tuple,
  type IAutoMovieContourLoft64,
  type IAutoMovieContourLoftEmission64,
  type IAutoMovieContourLoftSink64,
} from "@automovie/interface";

import type {
  IAutoMoviePrepareContourDocument64Document,
} from "../../../geometry/curve/IAutoMoviePrepareContourDocument64Document";
import { computeContourNormals64 } from "./computeContourNormals64";
import { generateContourLoft64 } from "./generateContourLoft64";

/**
 * Tessellate the contour kernel into its memory result.
 *
 * Coefficients and declared incidence keep their order.
 */
export function tessellateContourLoft64(
  input: IAutoMovieContourLoft64,
  document?: IAutoMoviePrepareContourDocument64Document,
): IAutoMovieContourLoft64.IResult {
  const vertices: Readonly<AutoMovieVector3Tuple>[] = [],
    triangles: [number, number, number][] = [];
  const sources: [
    string,
    readonly Readonly<AutoMovieVector3Tuple>[],
    number[],
  ][] = [];
  const sink: IAutoMovieContourLoftSink64 = {
    vertex: (index: number, pointMm: Readonly<AutoMovieVector3Tuple>): void => {
      if (index !== vertices.length)
        throw new Error("Contour vertex order differs from its memory sink");
      vertices.push(pointMm);
    },
    triangle: (a: number, b: number, c: number): void => {
      triangles.push([a, b, c]);
    },
    construction: (
      id: string,
      pointsMm: readonly Readonly<AutoMovieVector3Tuple>[],
      phase: (pointMm: Readonly<AutoMovieVector3Tuple>) => number,
    ): void => {
      const len: number = pointsMm.length;
      const phases: number[] = new Array<number>(len);
      for (let i: number = 0; i < len; ++i) phases[i] = phase(pointsMm[i]!);
      sources.push([id, pointsMm, phases]);
    },
  };
  const generated: IAutoMovieContourLoftEmission64 = generateContourLoft64(
    input,
    sink,
    document,
  );
  const normals: number[] = computeContourNormals64(vertices, triangles);
  const vCount: number = vertices.length;
  const positions: number[] = new Array<number>(vCount * 3);
  for (let i: number = 0; i < vCount; ++i) {
    const p: Readonly<AutoMovieVector3Tuple> = vertices[i]!;
    const o: number = i * 3;
    positions[o] = p[0] * 0.001;
    positions[o + 1] = p[1] * 0.001;
    positions[o + 2] = p[2] * 0.001;
  }
  const tCount: number = triangles.length;
  const indices: number[] = new Array<number>(tCount * 3);
  for (let i: number = 0; i < tCount; ++i) {
    const t: [number, number, number] = triangles[i]!;
    const o: number = i * 3;
    indices[o] = t[0];
    indices[o + 1] = t[1];
    indices[o + 2] = t[2];
  }
  const construction: IAutoMovieContourLoft64.IResult["construction"] =
    new Array(sources.length);
  for (let si: number = 0; si < sources.length; ++si) {
    const [id, pts, phases] = sources[si]!;
    const scaled: AutoMovieVector3Tuple[] = new Array(pts.length);
    for (let pi: number = 0; pi < pts.length; ++pi) {
      const p: Readonly<AutoMovieVector3Tuple> = pts[pi]!;
      scaled[pi] = [p[0] * 0.001, p[1] * 0.001, p[2] * 0.001];
    }
    construction[si] = { id, closed: true, points: scaled, phases };
  }
  return {
    primitiveRanges: generated.primitiveRanges,
    interactionObservations: generated.interactionObservations,
    stripObservations: generated.stripObservations,
    mesh: {
      positions,
      indices,
      normals,
      uvs: null,
      skin: null,
    },
    construction,
    unresolved: generated.unresolved,
  };
}

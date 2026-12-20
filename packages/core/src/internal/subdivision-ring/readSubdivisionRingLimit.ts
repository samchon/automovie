import {
  AutoMovieGeometryCurveMath64Operations,
  AutoMovieGeometrySubdivisionRingOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieLimitSubdivisionRing,
  IAutoMovieSubdivisionRing,
  IAutoMovieSubdivisionRingEigenbasis,
} from "@automovie/interface";

import type { ILimitSubdivisionRingBasis } from "./ILimitSubdivisionRingBasis";
import type { ILimitSubdivisionRingBasisShape } from "./ILimitSubdivisionRingBasisShape";
import type { ILimitSubdivisionRingSmooth } from "./ILimitSubdivisionRingSmooth";
import { crossTangent } from "./crossTangent";
import { length } from "./length";

import { limitSubdivisionRingUnit } from "./limitSubdivisionRingUnit";
import { oriented } from "./oriented";
import { side } from "./side";

import { winding } from "./winding";

const sub = AutoMovieGeometryCurveMath64Operations.sub;
const limitSubdivisionRingCross = AutoMovieGeometrySubdivisionRingOperations.limitSubdivisionRingCross;
const smoothLimit = AutoMovieGeometrySubdivisionRingOperations.smoothLimit;

export function readSubdivisionRingLimit(
  ring: IAutoMovieSubdivisionRing,
  vertex: number,
  basisOf: (
    ring: IAutoMovieSubdivisionRing,
  ) => IAutoMovieSubdivisionRingEigenbasis.IResult,
): IAutoMovieLimitSubdivisionRing.IResult {
  const edgeCount: number = ring.sharpness.length;
  const faceCount: number = ring.diagonals.length / 3;
  const sharp: number[] = [];
  ring.sharpness.forEach((s: number, i: number): void => {
    if (s > 0) sharp.push(i);
  });
  if (sharp.length <= 1 && edgeCount < 3)
    throw new Error(
      `subdivision limit normal at vertex ${vertex} is undefined`,
    );
  if (sharp.length === 0) {
    const smooth: ILimitSubdivisionRingSmooth = smoothLimit(ring);
    return {
      position: smooth.position,
      normals: [limitSubdivisionRingUnit(smooth.normal, vertex)],
      sectors: new Array<number>(faceCount).fill(0),
    };
  }
  if (sharp.length === 1) {
    const basis: ILimitSubdivisionRingBasis = basisOf(ring);
    return {
      position: basis.limit,
      normals: [
        oriented(
          limitSubdivisionRingCross(basis.tangents[0]!, basis.tangents[1]!),
          winding(ring, 0, edgeCount),
          vertex,
        ),
      ],
      sectors: new Array<number>(faceCount).fill(0),
    };
  }

  const centre: number[] = ring.centre;
  function edge(i: number): number[] {
    return ring.edges.slice((i % edgeCount) * 3, (i % edgeCount) * 3 + 3);
  }
  let position: number[];
  if (sharp.length === 2) {
    const first: number[] = edge(sharp[0]!);
    const last: number[] = edge(sharp[1]!);
    position = centre.map(
      (x: number, axis: number): number =>
        (first[axis]! + 4 * x + last[axis]!) / 6,
    );
  } else position = centre.slice();
  const bounds: Array<[number, number]> = [];
  for (let t: number = 0; t + 1 < sharp.length; ++t)
    bounds.push([sharp[t]!, sharp[t + 1]!]);
  if (edgeCount === faceCount)
    bounds.push([sharp[sharp.length - 1]!, sharp[0]! + edgeCount]);
  const sectors: number[] = new Array<number>(faceCount).fill(0);
  const normals: number[][] = bounds.map(
    ([lead, trail]: [number, number], sector: number): number[] => {
      for (let i: number = lead; i < trail; ++i)
        sectors[i % edgeCount] = sector;
      const turn: number[] = winding(ring, lead, trail);
      if (sharp.length === 2 && trail - lead === 3) {
        const basis: ILimitSubdivisionRingBasisShape =
          basisOf(side(ring, lead, trail));
        return oriented(
          limitSubdivisionRingCross(basis.tangents[0]!, basis.tangents[1]!),
          turn,
          vertex,
        );
      }
      if (sharp.length === 2)
        return limitSubdivisionRingUnit(
          limitSubdivisionRingCross(
            sub(edge(lead), edge(trail)),
            crossTangent(ring, lead, trail),
          ),
          vertex,
        );
      const a: number[] = sub(edge(lead), centre);
      const b: number[] = sub(edge(trail), centre);
      const normal: number[] = limitSubdivisionRingCross(a, b);
      if (length(normal) <= 1e-9 * length(a) * length(b))
        return limitSubdivisionRingUnit(turn, vertex);
      return oriented(normal, turn, vertex);
    },
  );
  return { position, normals, sectors };
}

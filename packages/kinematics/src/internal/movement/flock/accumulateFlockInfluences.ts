import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IFlockInfluence } from "./IFlockInfluence";

/** Measure each pair once and add each member's terms in input order. */
export function accumulateFlockInfluences(
  points: readonly Vector[],
  headings: readonly Vector[],
  repulsion: number,
  orientation: number,
  attraction: number,
  visibility: number,
  sums: readonly IFlockInfluence[],
  zero: Vector,
): void {
  for (const sum of sums) {
    sum.away = undefined;
    sum.aligned = undefined;
    sum.toward = undefined;
  }
  for (let i: number = 0; i + 1 < points.length; ++i) {
    const at: Vector = points[i]!;
    const sum: IFlockInfluence = sums[i]!;
    const heading: Vector = headings[i]!;
    for (let j: number = i + 1; j < points.length; ++j) {
      const offset: Vector = V.subtract(points[j]!, at);
      const distance: number = V.length(offset);
      if (distance === 0 || distance > attraction) continue;

      const other: IFlockInfluence = sums[j]!;
      const repelling: boolean = distance < repulsion;
      if (!repelling && sum.away !== undefined && other.away !== undefined)
        continue;
      const direction: Vector = Number.isFinite(1 / distance)
        ? V.scale(offset, 1 / distance)
        : V.normalize(offset);
      if (repelling) {
        sum.away = V.subtract(sum.away ?? zero, direction);
        other.away = V.add(other.away ?? zero, direction);
        continue;
      }

      const otherHeading: Vector = headings[j]!;
      const firstSees: boolean =
        sum.away === undefined && !(V.dot(heading, direction) < visibility);
      const secondSees: boolean =
        other.away === undefined &&
        !(-V.dot(otherHeading, direction) < visibility);
      if (distance < orientation) {
        if (firstSees) sum.aligned = V.add(sum.aligned ?? zero, otherHeading);
        if (secondSees) other.aligned = V.add(other.aligned ?? zero, heading);
      } else {
        if (firstSees) sum.toward = V.add(sum.toward ?? zero, direction);
        if (secondSees)
          other.toward = V.subtract(other.toward ?? zero, direction);
      }
    }
  }
}

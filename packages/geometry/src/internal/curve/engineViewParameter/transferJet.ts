import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { at } from "./at";
import { contains } from "./contains";
import { dividesBinary64 } from "./dividesBinary64";
import { inverseJet } from "./inverseJet";
import { jet } from "./jet";
import { jetRepresentable } from "./jetRepresentable";
import { parameterJetTerms } from "./parameterJetTerms";
import { sameParameter } from "./sameParameter";
import { transferSharedAngleJet } from "./transferSharedAngleJet";

/**
 * Derivatives of one source coordinate in another at the same station.
 *
 * `null` outside either domain or where the chain rule leaves binary64.
 */
export function transferJet(
  source: IAutoMovieConstructionOutlineParameter | undefined,
  target: IAutoMovieConstructionOutlineParameter | undefined,
  station: number,
): [number, number] | null {
  if (!contains(source, station) || !contains(target, station)) return null;
  if (source === undefined) return inverseJet(target, station);
  if (sameParameter(source, target)) return [1, 0];

  // Cancel common square-root factors symbolically before evaluating a pole.
  if (
    source.type === "root" &&
    target?.type === "angle" &&
    source.pole === (source.end === "bottom" ? target.bottom : target.top)
  ) {
    if (station - target.bottom < 0 || target.top - station < 0) return null;
    const lower: number = Math.sqrt(station - target.bottom);
    const upper: number = Math.sqrt(target.top - station);
    return source.end === "bottom"
      ? [upper / 2, -lower / 4]
      : [lower / 2, upper / 4];
  }
  if (
    source.type === "angle" &&
    target?.type === "root" &&
    target.pole === (target.end === "bottom" ? source.bottom : source.top)
  ) {
    const other: number =
      target.end === "bottom" ? source.top - station : station - source.bottom;
    if (other <= 0) return null;
    const root: number = Math.sqrt(other);
    const coordinate: number = at(target, station);
    if (
      !dividesBinary64(2, root) ||
      !dividesBinary64(2 * coordinate, other * root)
    )
      return null;
    return [2 / root, (2 * coordinate) / other / root];
  }
  if (source.type === "angle" && target?.type === "angle") {
    if (source.bottom === target.bottom)
      return transferSharedAngleJet(
        station - source.bottom,
        source.top - station,
        target.top - station,
        target.top - source.top,
      );
    if (source.top === target.top)
      return transferSharedAngleJet(
        source.top - station,
        station - source.bottom,
        station - target.bottom,
        target.bottom - source.bottom,
      );
  }
  const inverse: [number, number] | null = inverseJet(target, station);
  if (inverse === null) return null;
  const terms: ReturnType<typeof parameterJetTerms> = parameterJetTerms(
    source,
    station,
  );
  const forward: [number, number] | null = jet(source, station, terms);
  if (
    forward === null ||
    !jetRepresentable(source, station, terms) ||
    !AutoMovieGeometryMath.fitsBinary64Product(forward[0], inverse[0]) ||
    !AutoMovieGeometryMath.fitsBinary64Product(inverse[0], inverse[0]) ||
    !AutoMovieGeometryMath.fitsBinary64Product(
      forward[1],
      inverse[0] * inverse[0],
    ) ||
    !AutoMovieGeometryMath.fitsBinary64Product(forward[0], inverse[1]) ||
    Math.abs(forward[1] * inverse[0] * inverse[0]) >
      Number.MAX_VALUE - Math.abs(forward[0] * inverse[1])
  )
    return null;
  return [
    forward[0] * inverse[0],
    forward[1] * inverse[0] * inverse[0] + forward[0] * inverse[1],
  ];
}

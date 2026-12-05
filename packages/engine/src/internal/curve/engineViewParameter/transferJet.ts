import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";
import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";

import { at } from "./at";
import { contains } from "./contains";
import { jetRepresentable } from "./jetRepresentable";
import { jet } from "./jet";
import { inverseJet } from "./inverseJet";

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
  if (same(source, target)) return [1, 0];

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
      target.end === "bottom"
        ? source.top - station
        : station - source.bottom;
    if (other <= 0) return null;
    const root: number = Math.sqrt(other);
    const coordinate: number = at(target, station);
    if (!divides(2, root) || !divides(2 * coordinate, other * root))
      return null;
    return [2 / root, (2 * coordinate) / other / root];
  }
  if (source.type === "angle" && target?.type === "angle") {
    if (source.bottom === target.bottom)
      return shared(
        station - source.bottom,
        source.top - station,
        target.top - station,
        target.top - source.top,
      );
    if (source.top === target.top)
      return shared(
        source.top - station,
        station - source.bottom,
        station - target.bottom,
        target.bottom - source.bottom,
      );
  }
  const inverse: [number, number] | null = inverseJet(target, station);
  const forward: [number, number] | null = jet(source, station);
  if (
    inverse === null ||
    forward === null ||
    !jetRepresentable(source, station) ||
    !AutoMovieEngineMath.fitsBinary64Product(forward[0], inverse[0]) ||
    !AutoMovieEngineMath.fitsBinary64Product(inverse[0], inverse[0]) ||
    !AutoMovieEngineMath.fitsBinary64Product(
      forward[1],
      inverse[0] * inverse[0],
    ) ||
    !AutoMovieEngineMath.fitsBinary64Product(forward[0], inverse[1]) ||
    Math.abs(forward[1] * inverse[0] * inverse[0]) >
      Number.MAX_VALUE - Math.abs(forward[0] * inverse[1])
  )
    return null;
  return [
    forward[0] * inverse[0],
    forward[1] * inverse[0] * inverse[0] + forward[0] * inverse[1],
  ];
}

/**
 * Read the transfer jet of two angle maps sharing an endpoint.
 *
 * The common square-root factor cancels; absent where the root ratio
 * overflows. `common`, `other` and `reach` are the station's distances from
 * the shared, source-other and target-other endpoints; `shift` is target
 * less source other endpoint.
 */
function shared(
  common: number,
  other: number,
  reach: number,
  shift: number,
): [number, number] | null {
  if (other <= 0 || reach < 0 || common < 0) return null;
  const root: number = Math.sqrt(other);
  if (!divides(Math.sqrt(reach), root)) return null;
  if (common === 0) return [Math.sqrt(reach) / root, 0];
  if (!divides(shift, other) || !divides(Math.sqrt(common), root)) return null;
  const ratio: number = shift / other / 2;
  const roots: number = Math.sqrt(common) / root;
  if (!AutoMovieEngineMath.fitsBinary64Product(ratio, roots)) return null;
  return [Math.sqrt(reach) / root, ratio * roots];
}

/** Whether a quotient stays within binary64, before it is formed. */
function divides(numerator: number, denominator: number): boolean {
  return (
    denominator !== 0 &&
    Math.abs(numerator) <= Math.abs(denominator) * Number.MAX_VALUE
  );
}

/** Whether two maps have exactly equal endpoint data; copies count. */
function same(
  source: IAutoMovieConstructionOutlineParameter,
  target: IAutoMovieConstructionOutlineParameter | undefined,
): boolean {
  return source.type === "root"
    ? target?.type === "root" &&
        source.pole === target.pole &&
        source.end === target.end
    : target?.type === "angle" &&
        source.bottom === target.bottom &&
        source.top === target.top;
}

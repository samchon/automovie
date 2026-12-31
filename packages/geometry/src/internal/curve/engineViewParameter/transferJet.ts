import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

import { MINIMUM_NORMAL_BINARY64 } from "../../binary64/MINIMUM_NORMAL_BINARY64";
import { at } from "./at";
import { contains } from "./contains";
import { inverseJet } from "./inverseJet";
import { jet } from "./jet";
import { parameterJetTerms } from "./parameterJetTerms";
import { resolveParameterTransfer } from "./resolveParameterTransfer";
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
    // Both divisions grow or both shrink. Forming other * root first
    // could lose the finite zero-curvature limit at a shared pole.
    const second: number = (2 * coordinate) / other / root;
    return Math.abs(second) === Infinity ? null : [2 / root, second];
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
  if (forward === null) return null;
  // The station identity cannot restore a lost exponent.
  if (target === undefined)
    return Math.max(Math.abs(forward[0]), Math.abs(forward[1])) === Infinity ? null : forward;
  // A small target speed can bring even an overflowing source curvature
  // back into range. A large speed can restore an underflowed derivative.
  if (forward[0] >= MINIMUM_NORMAL_BINARY64 && forward[0] < Infinity &&
      Math.abs(forward[1]) >= MINIMUM_NORMAL_BINARY64 && Math.abs(forward[1]) < Infinity) {
    const first: number = forward[0] * inverse[0];
    const bent: number = forward[1] * inverse[0] * inverse[0];
    const drift: number = forward[0] * inverse[1];
    const scale: number = Math.max(Math.abs(bent), Math.abs(drift));
    // Opposing products must cancel before either overflows or loses its low bits.
    if (scale < Infinity && first < Infinity) {
      const second: number = bent + drift;
      if (Math.abs(second) < Infinity && Math.abs(second) >= scale / 2 &&
          Math.abs(second) >= MINIMUM_NORMAL_BINARY64) return [first, second];
    }
  }
  return resolveParameterTransfer(source, target, station);
}

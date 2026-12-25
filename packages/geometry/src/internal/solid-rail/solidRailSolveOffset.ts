import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";

export function solidRailSolveOffset(
  along: (l: number) => ISolidSurfaceJet1 | null,
  d: readonly [number, number],
  from: Readonly<AutoMovieVector3Tuple>,
  width: number,
  steps: number,
  rounding: number,
  start?: number,
): number | null {
  if (width <= 0) return null;
  const j0: ISolidSurfaceJet1 | null = along(0);
  if (j0 === null) return null;
  const speed: number = AutoMovieGeometrySolidVector.norm(
    AutoMovieGeometrySolidVector.combine([
      [d[0], j0.u],
      [d[1], j0.v],
    ]),
  );
  // Own tangent speed norm can overflow binary64.
  if (speed <= 0 || speed === Infinity) return null;
  let l: number = (start ?? width) / speed;
  // Own step ratio division can overflow binary64.
  if (l <= 0 || l === Infinity) return null;
  const tolerance: number =
    rounding * (width + AutoMovieGeometrySolidVector.norm(from));
  // Own tolerance product can overflow binary64.
  if (tolerance < 0 || tolerance === Infinity) return null;
  let lower: number = 0;
  let upper: number = Infinity;
  let accepted: number | null = null;
  for (let step: number = 0; step < steps || accepted !== null; step++) {
    const j: ISolidSurfaceJet1 | null = along(l);
    if (j === null) return accepted;
    const r: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
      j.p,
      from,
    );
    const chord: number = AutoMovieGeometrySolidVector.norm(r);
    // Own chord norm can overflow binary64.
    if (chord <= 0 || chord === Infinity) return accepted;
    const miss: number = chord - width;
    const rate: number =
      AutoMovieGeometrySolidVector.dot(
        r,
        AutoMovieGeometrySolidVector.combine([
          [d[0], j.u],
          [d[1], j.v],
        ]),
      ) / chord;
    // Own radial rate division can overflow binary64.
    if (Math.abs(rate) === Infinity) return accepted;
    if (rate <= 0) {
      if (accepted !== null) return accepted;
      // A changing chart speed can carry the tangent estimate past a
      // chord maximum. Search back toward the last rising sample even
      // when the chord has already fallen below the target. The turn
      // bounds the search only. Acceptance still needs a rising chord
      // within tolerance on this ray.
      upper = l;
      l = lower + (upper - lower) / 2;
      if (l <= lower || l >= upper) return null;
      continue;
    }
    if (accepted !== null) return Math.abs(miss) <= tolerance ? l : accepted;
    // The chord grows along the forward ray. Once it crosses the target,
    // bisect whenever Newton would leave the remaining interval.
    if (miss < 0) lower = l;
    else upper = l;
    const next: number = l - miss / rate;
    if (Math.abs(miss) <= tolerance) {
      // The last Newton correction determines shared seam coordinates.
      // Keep the tested point if that correction cannot be certified.
      if (next <= lower || next >= upper) return l;
      accepted = l;
      l = next;
    } else if (next > lower && next < upper) l = next;
    else if (upper === Infinity) return null;
    else l = lower + (upper - lower) / 2;
  }
  return null;
}

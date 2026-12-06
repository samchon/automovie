import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionSplitBand,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";

/**
 * Read the strip columns per mesh column for a curved seam, at most 16.
 *
 * At a fork a chord deviates from its side's tangent by half that side's
 * turn per column, out of the host's tangent plane (O(h kappa); 7.0 deg at
 * 11.25 deg per column). `F` is the largest adjacent-chord turn next to
 * either fork in degrees, rounded up, so each chord deviates at most half a
 * degree; mesh columns are every `F`-th strip column. A straight chord,
 * whose corners are declared creases, takes 1.
 */
export function createConstructionSplitBandRefine(input: IAutoMovieConstructionSplitBand.IInput): number {
  const seam: IAutoMovieConstructionSplitBand.IInput["seam"] = input.seam;
  if (seam === undefined) return 1;
  // Bound after the straight-chord return, so the hoisted reader below sees
  // a present seam curve.
  const curve: NonNullable<
    IAutoMovieConstructionSplitBand.IInput["seam"]
  >["curve"] = seam.curve;
  const n: number = input.count;
  const m: number = n / 2;
  const [alpha, beta]: [number, number] = input.arc;
  /** Read the host ring's point at arc column `k`. */
  function ring(k: number): AutoMovieVector3Tuple {
    return input.host.surface.jet(
      input.host.station,
      alpha + ((beta - alpha) * k) / m,
    ).p;
  }
  const start: AutoMovieVector3Tuple = ring(0);
  const finish: AutoMovieVector3Tuple = ring(m);
  const reversed: boolean =
    AutoMovieEngineSolidVector.norm(AutoMovieEngineSolidVector.sub(curve.ends[0], finish)) > AutoMovieEngineSolidVector.norm(AutoMovieEngineSolidVector.sub(curve.ends[0], start));
  /** Read the seam's point at seam column `k`, from `m` to `n`. */
  function onSeam(k: number): AutoMovieVector3Tuple {
    return curve.at(reversed ? 1 - (k - m) / m : (k - m) / m).point;
  }
  /** Measure the turn between chords `ab` and `bc`, in degrees. */
  function turn(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
    c: AutoMovieVector3Tuple,
  ): number {
    const u: AutoMovieVector3Tuple | null = AutoMovieEngineSolidVector.unit(
      AutoMovieEngineSolidVector.sub(b, a),
    );
    const v: AutoMovieVector3Tuple | null = AutoMovieEngineSolidVector.unit(
      AutoMovieEngineSolidVector.sub(c, b),
    );
    return u === null || v === null
      ? 0
      : (Math.acos(Math.max(-1, Math.min(1, AutoMovieEngineSolidVector.dot(u, v)))) * 180) / Math.PI;
  }
  const turns: number[] = [
    turn(ring(0), ring(1), ring(2)),
    turn(ring(m - 2), ring(m - 1), ring(m)),
    turn(finish, onSeam(m + 1), onSeam(m + 2)),
    turn(onSeam(n - 2), onSeam(n - 1), start),
  ];
  return Math.min(16, Math.max(1, Math.ceil(Math.max(...turns))));
}

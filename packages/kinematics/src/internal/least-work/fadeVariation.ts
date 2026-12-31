import { AutoMovieGeometryMath } from "@automovie/geometry";

/** How a rate beside a way runs out. */
interface IFade {
  /** Radians per second of a damped pace, or `null` for an even one. */
  readonly pull: number | null;

  /** Seconds over which an even pace lets it run out. */
  readonly fades: number;
}

/**
 * Bound the way that a rate of 1 goes while it runs out, and its first to fourth rate, from one second
 * behind its begin to a later one.
 *
 * A damped pace goes `t exp(-pull t)`. An even one goes two cubics of `fadeRate`, which join in the middle.
 */
export function fadeVariation(
  { pull, fades }: IFade,
  from: number,
  to: number,
): Float64Array {
  if (pull !== null) {
    // The rate of order `k` is `(-pull)^(k - 1) (k - pull t) exp(-pull t)`.
    const [first, last]: readonly [number, number] = [pull * from, pull * to];
    const left: number = AutoMovieGeometryMath.exp(-first);
    let scale: number = left / pull;
    return Float64Array.from({ length: 5 }, (_, order: number): number => {
      const rate: number = scale * Math.max(Math.abs(order - first), Math.abs(order - last));
      scale *= pull;
      return rate;
    });
  }
  return from >= fades
    ? Float64Array.of(fades / 2, 0, 0, 0, 0)
    : Float64Array.of(fades / 2, 1, 2 / fades, 4 / (fades * fades), 0);
}

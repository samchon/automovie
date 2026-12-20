import { AutoMovieGeometryMath } from "@automovie/geometry";
/**
 * The width share along a run: whole up to `from`, down to `least` at `to` by the quintic smoothstep, `least` past it.
 *
 * @param station The station, mm.
 * @param from Where the groove starts to narrow, mm.
 * @param to Where it has narrowed to its remainder, mm, past `from`.
 * @param least The remainder's width share, in (0, 1].
 */
export function humanGrooveFadeShare(
  station: number,
  from: number,
  to: number,
  least: number,
): number {
  if (to <= from)
    throw new Error("groove fade: the narrowing needs a stretch to run over");
  if (least <= 0 || least > 1)
    throw new Error("groove fade: the remainder's width share lies in (0, 1]");
  const t: number = Math.min(1, Math.max(0, (station - from) / (to - from)));
  return 1 -
    (1 -
    least) * (10 * AutoMovieGeometryMath.pow(t, 3) - 15 * AutoMovieGeometryMath.pow(t, 4) +
    6 * AutoMovieGeometryMath.pow(t, 5));
}

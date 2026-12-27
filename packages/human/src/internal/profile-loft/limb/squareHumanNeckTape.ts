import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Leans of the plane that are tried, in degrees forward from upright, and the ends between which the least one is taken. */
const LEAN: { readonly middle: number; readonly step: number; readonly most: number } = { middle: 25, step: 10, most: 45 };
/** Way between the nearer planes, in degrees. */
const NEAR: number = 6;

/**
 * Girth of a neck through one point of its throat, in millimetres.
 *
 * The girth is taken square to the axis of the neck (ISO 8559-1 5.3.2, ANSUR II). An oblique section of a column is longer than the one
 * square to it, so of all planes through a point the one with the least tape stands square to the neck. The bones do not tell its
 * axis: they lean 7 degrees where the nape leans 24 and the throat 5. Three planes lay a parabola, three nearer ones another round the
 * least place of the first, and its least value is the girth.
 *
 * @param read Tape in the plane of a normal: left, up and forward.
 */
export function squareHumanNeckTape(read: (normal: AutoMovieVector3Tuple) => number): number {
  const { middle, step, most } = LEAN;
  const at = (degrees: number): number => {
    const lean: number = degrees * Math.PI / 180;
    return read([0, AutoMovieGeometryMath.cos(lean), AutoMovieGeometryMath.sin(lean)]);
  };
  /** Lean of the least tape by three planes, and that tape. */
  const least = (lean: number, apart: number): readonly [lean: number, girth: number] => {
    const [low, mean, high]: [number, number, number] = [at(lean - apart), at(lean), at(lean + apart)];
    const bend: number = low - 2 * mean + high;
    const off: number = bend > 0 ? (low - high) / (2 * bend) : low < high ? -1 : 1;
    return [lean + apart * off, bend > 0 && Math.abs(off) <= 1 ? mean - bend * off * off / 2 : Math.min(low, mean, high)];
  };
  return least(Math.max(0, Math.min(most, least(middle, step)[0])), NEAR)[1];
}

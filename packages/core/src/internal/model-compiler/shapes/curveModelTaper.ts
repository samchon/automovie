import type {
  IAutoMovieModelShapeBar,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A flat bar's centre line at a share of it from 0 to 1, with its derivative: the
 * quadratic Bézier curve that leaves the origin along `+Y` and ends `bend`
 * behind it.
 *
 * @throws {Error} If it bends by its whole length or more.
 */
export function curveModelTaper(
  shape: IAutoMovieModelShapeBar,
  share: number,
): {
  readonly point: IAutoMovieVector3;
  readonly tangent: IAutoMovieVector3;
} {
  const { length, bend = 0 } = shape;
  if (!(length > 0 && length < Infinity && Math.abs(bend) < length))
    throw new Error(`its bend of ${bend} leaves its length of ${length} no rise`);
  const rise: number = Math.sqrt(length * length - bend * bend);
  return {
    point: { x: 0, y: rise * share, z: -bend * share * share },
    tangent: { x: 0, y: rise, z: -2 * bend * share },
  };
}

import { AutoMovieGeometrySplineCurve } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanRootVectorJet } from "./IHumanRootVectorJet";

/**
 * New periodic target clock2, in mm per radian and per squared radian of
 * original target clock.
 */
export function prepareHumanRootVectorJet(
  values: readonly AutoMovieVector3Tuple[],
): (clock: number) => IHumanRootVectorJet {
  const xy: number[] = AutoMovieGeometrySplineCurve.interpolate(
    values.map((point: AutoMovieVector3Tuple): [number, number] => [
      point[0],
      point[1],
    ]),
  );
  const zz: number[] = AutoMovieGeometrySplineCurve.interpolate(
    values.map((point: AutoMovieVector3Tuple): [number, number] => [
      point[2],
      0,
    ]),
  );
  return (
    c: number,
  ): { p: AutoMovieVector3Tuple; first: AutoMovieVector3Tuple; second: AutoMovieVector3Tuple } => {
    const a: ReturnType<typeof AutoMovieGeometrySplineCurve.jet> = AutoMovieGeometrySplineCurve.jet(
      xy,
      values.length,
      c,
    ),
      b: ReturnType<typeof AutoMovieGeometrySplineCurve.jet> = AutoMovieGeometrySplineCurve.jet(
        zz,
        values.length,
        c,
      );
    return {
      p: [a[0], a[1], b[0]],
      first: [a[2], a[3], b[2]],
      second: [a[4], a[5], b[4]],
    };
  };
}

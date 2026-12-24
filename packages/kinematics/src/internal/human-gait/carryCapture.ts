import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieHullEdge,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Carry a capture point through a support that steers it as well as it can.
 *
 * The capture point runs from a pressure `p` as `p + (point - p) e^(w t)`, so one
 * pressure brings it to any aim. The support gives the nearest pressure it has
 * (Koolen et al. 2012, International Journal of Robotics Research 31:1094).
 *
 * @param props.point The capture point, `x + v / w`.
 * @param props.aim Where it is wanted afterwards.
 * @param props.hull The support seen from above.
 * @param props.frequency The pendulum's `w`, per second.
 */
export function carryCapture(props: {
  point: IAutoMovieVector3;
  aim: IAutoMovieVector3;
  hull: readonly IAutoMovieVector3[];
  frequency: number;
  seconds: number;
}): IAutoMovieVector3 {
  const { point, aim, hull, frequency, seconds } = props;
  const wanted: IAutoMovieVector3 = V.addScaled(
    point,
    V.subtract(point, aim),
    1 / Math.expm1(frequency * seconds),
  );
  let pressure: IAutoMovieVector3 = wanted;
  if (!Math3.preparePointInHull(hull)(wanted)) {
    const { start, end }: IAutoMovieHullEdge = Math3.prepareNearestHullEdge(hull)(
      wanted,
    );
    pressure =
      { ...Math3.prepareClosestPointOnSegmentXZ(start, end)(wanted), y: point.y };
  }
  return V.addScaled(
    pressure,
    V.subtract(point, pressure),
    Math.exp(frequency * seconds),
  );
}

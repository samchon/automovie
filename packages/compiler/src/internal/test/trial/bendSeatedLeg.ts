import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * The angles of a leg whose foot stands flat before a seat, by the law of cosines.
 *
 * @param stature Metres.
 * @param drop Metres from the hip down to the ankle.
 * @param ahead Metres from the hip forward to the ankle.
 * @returns Degrees: the thigh raised forward, the knee bent, the foot lifted.
 */
export function bendSeatedLeg(stature: number, drop: number, ahead: number): {
  readonly hip: number;
  readonly knee: number;
  readonly ankle: number;
} {
  const thigh: number = 0.245 * stature;
  const shank: number = 0.246 * stature;
  const fold: number = AutoMovieGeometryMath.acos(
    (drop * drop + ahead * ahead - thigh * thigh - shank * shank) / (2 * thigh * shank),
  );
  const raise: number = AutoMovieGeometryMath.atan2(ahead, drop) +
    AutoMovieGeometryMath.atan2(shank * AutoMovieGeometryMath.sin(fold), thigh + shank * AutoMovieGeometryMath.cos(fold));
  return {
    hip: AutoMovieGeometryMath.degrees(raise),
    knee: AutoMovieGeometryMath.degrees(fold),
    ankle: AutoMovieGeometryMath.degrees(fold - raise),
  };
}

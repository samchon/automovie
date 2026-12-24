import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Find how far the thigh of a leg with a square knee rises over the level.
 *
 * The sole is flat on the floor. A thigh that rises by `e` leans the shin by the
 * same angle, so the height of the hip is `sole + a cos e - b sin e`, where `a` and
 * `b` join the upright and forward lengths of both links at rest.
 *
 * @param props.hip The hip at rest, as the knee, the ankle and the sole are.
 * @param props.height Metres from the floor to the hip.
 * @returns Radians, or `undefined` where the leg cannot hold the hip there.
 */
export function squareLeg(props: {
  hip: IAutoMovieVector3;
  knee: IAutoMovieVector3;
  ankle: IAutoMovieVector3;
  sole: IAutoMovieVector3;
  height: number;
}): number | undefined {
  const { hip, knee, ankle, sole, height } = props;
  const a: number = knee.y - ankle.y - (knee.z - hip.z);
  const b: number = hip.y - knee.y + ankle.z - knee.z;
  const share: number = (height - (ankle.y - sole.y)) / Math.hypot(a, b);
  return share > 0 && share < 1
    ? Math.acos(share) - Math.atan2(b, a)
    : undefined;
}

import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A waypoint that takes a straight leg round a point it would pass too near
 * (`walkApproach`): abeam the point at the passing distance, on the side of the leg
 * the point already lies away from, or none when the leg passes clear or the
 * point lies beyond either end.
 * Parameter pass: The least passing distance, metres.
 * Returns: The waypoint on the floor of the leg from its start to its end,
 * floor metres, about the point to pass; undefined where there is none.
 */
export function prepareApproachAbeam(
  pass: number,
): (
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  point: IAutoMovieVector3,
) => IAutoMovieVector3 | undefined {
  return (from, to, point) => {
    const dx: number = to.x - from.x;
    const dz: number = to.z - from.z;
    const length: number = Math.hypot(dx, dz);
    if (length < 1e-9) return undefined;
    const ux: number = dx / length;
    const uz: number = dz / length;
    const along: number = (point.x - from.x) * ux + (point.z - from.z) * uz;
    if (along <= 0 || along >= length) return undefined;
    const across: number = (point.x - from.x) * -uz + (point.z - from.z) * ux;
    if (Math.abs(across) >= pass) return undefined;
    const side: number = across >= 0 ? -1 : 1;
    return {
      x: point.x + side * pass * -uz,
      y: 0,
      z: point.z + side * pass * ux,
    };
  };
}

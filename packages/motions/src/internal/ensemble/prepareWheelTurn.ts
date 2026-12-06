import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Turn a point about a pivot by degrees about +Y, as a heading turns.
 */
export function prepareWheelTurn(
  pivot: IAutoMovieVector3,
  degrees: number,
): (p: IAutoMovieVector3) => IAutoMovieVector3 {
  const radians: number = (degrees * Math.PI) / 180;
  const cosine: number = Math.cos(radians);
  const sine: number = Math.sin(radians);
  return (p: IAutoMovieVector3): IAutoMovieVector3 => {
    const dx: number = p.x - pivot.x;
    const dz: number = p.z - pivot.z;
    return {
      x: pivot.x + dx * cosine + dz * sine,
      y: 0,
      z: pivot.z - dx * sine + dz * cosine,
    };
  };
}

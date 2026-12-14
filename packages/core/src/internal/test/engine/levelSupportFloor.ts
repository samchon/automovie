import type { IAutoMovieSurface } from "@automovie/interface";


/** A constant-height floor with a known closed XZ interval. */
export function levelSupportFloor(
  id: string,
  left: number,
  right: number,
  y: number,
): IAutoMovieSurface {
  return {
    id,
    kind: "floor",
    polygon: [
      { x: left, y: 0, z: -1 },
      { x: right, y: 0, z: -1 },
      { x: right, y: 0, z: 1 },
      { x: left, y: 0, z: 1 },
    ],
    height: { kind: "constant", value: y },
  };
}

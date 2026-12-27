import type { IPlaceShape } from "./IPlaceShape";
import type { IPlanePoint } from "./IPlanePoint";

/**
 * The places at which two lines or circles meet: none, one or two.
 *
 * @param slack Metres by which two of them may miss each other and still touch.
 */
export function meetShapes(
  a: IPlaceShape,
  b: IPlaceShape,
  slack: number,
): readonly IPlanePoint[] {
  if (a.type === "edge" && b.type === "edge") {
    const determinant: number = a.x * b.z - b.x * a.z;
    if (determinant === 0) return [];
    return [
      {
        x: (a.size * b.z - b.size * a.z) / determinant,
        z: (a.x * b.size - b.x * a.size) / determinant,
      },
    ];
  }
  if (a.type === "edge") return meetShapes(b, a, slack);
  if (a.size < 0) return [];
  if (b.type === "edge") {
    const away: number = b.x * a.x + b.z * a.z - b.size;
    if (Math.abs(away) > a.size + slack) return [];
    return beside(
      a.x - away * b.x,
      a.z - away * b.z,
      b.x,
      b.z,
      a.size * a.size - away * away,
    );
  }
  const [x, z] = [b.x - a.x, b.z - a.z];
  const distance: number = Math.sqrt(x * x + z * z);
  if (
    b.size < 0 ||
    distance === 0 ||
    distance > a.size + b.size + slack ||
    distance < Math.abs(a.size - b.size) - slack
  )
    return [];
  const along: number = (distance * distance + a.size * a.size -
    b.size * b.size) /
    (2 *
    distance);
  const [nx, nz] = [x / distance, z / distance];
  return beside(
    a.x + along * nx,
    a.z + along * nz,
    nx,
    nz,
    a.size * a.size - along * along,
  );

  /** Both places at a squared distance from a middle, square to a normal. */
  function beside(
    middleX: number,
    middleZ: number,
    normalX: number,
    normalZ: number,
    squared: number,
  ): readonly IPlanePoint[] {
    // Two shapes that only touch have a square of 0, which rounding may bring below it.
    if (squared <= 0) return [{ x: middleX, z: middleZ }];
    const half: number = Math.sqrt(squared);
    return [
      { x: middleX - half * normalZ, z: middleZ + half * normalX },
      { x: middleX + half * normalZ, z: middleZ - half * normalX },
    ];
  }
}

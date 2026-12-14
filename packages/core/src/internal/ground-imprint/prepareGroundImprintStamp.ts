import type { IGroundImprintBounds } from "./IGroundImprintBounds";

/** Factor the uniform rectangular node mask into two linear interpolants. */
export function prepareGroundImprintStamp(
  { left, right, near, far }: IGroundImprintBounds,
  inverseSpacing: number,
  depth: number,
): (x: number, z: number) => number {
  return (x: number, z: number): number => {
    const wx: number = Math.min(
      1,
      Math.min(x - left, right - x) * inverseSpacing,
    );
    const wz: number = Math.min(
      1,
      Math.min(z - near, far - z) * inverseSpacing,
    );
    return depth * wx * wz;
  };
}

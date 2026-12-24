import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type {
  IAutoMovieGarmentStretchSet,
  IAutoMovieGarmentWearer,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Express the declared joint-relative bounds on one neutral skin triangle.
 * Work with twice the midpoints and clear positive denominators before
 * clipping. A width in the same span's units cancels its square root.
 */
export function garmentRegionPlanes(
  joints: IAutoMovieGarmentWearer["joints"],
  skin: readonly number[],
  part: IAutoMovieGarmentStretchSet.IPart,
): Point[] | null {
  const { leftUpperLeg: l, rightUpperLeg: r, leftUpperArm: a, rightUpperArm: b,
    leftLowerLeg: k, rightLowerLeg: j } = joints;
  if (!l || !r || !part.bounds.length) return null;
  const points: IAutoMovieVector3[] = [l, r, a ?? l, b ?? r, k ?? l, j ?? r];
  const planes: Point[] = [];
  for (const bound of part.bounds) {
    const value: number = bound.type === "within"
      ? bound.width
      : "leg" in bound.height
        ? bound.height.leg
        : bound.height.torso;
    const grid: bigint[] = AutoMovieGeometryBinary64Operations.finiteBinary64Grid(
      [
        ...skin,
        ...points.flatMap((point: IAutoMovieVector3): number[] => [point.x, point.y, point.z]),
        value,
        1,
      ],
    );
    const unit: bigint = grid[28]!;
    const factor: bigint = grid[27]!;
    const hip: bigint = grid[10]! + grid[13]!;
    const torso: bigint = grid[16]! + grid[19]! - hip;
    const leg: bigint = hip - grid[22]! - grid[25]!;
    function corners(read: (i: number) => bigint): Point {
      return [read(0), read(3), read(6)];
    }
    if (bound.type !== "within") {
      const lower: boolean = "leg" in bound.height;
      if (lower ? !k || !j || leg <= 0n : !a || !b || torso <= 0n) return null;
      const level: bigint = hip * unit + factor * (lower ? leg : torso);
      const sign: bigint = bound.type === "above" ? 1n : -1n;
      planes.push(
        corners(
          (i: number): bigint => sign * (2n * grid[i + 1]! * unit - level),
        ),
      );
      continue;
    }
    const { midline, axis }: IAutoMovieGarmentStretchSet.IFrame = part.frame;
    if (factor < 0n || axis !== part.frame.unit) return null;
    if (
      (axis === "shoulders" ||
      midline === "torso") &&
      (!a ||
      !b ||
      torso <= 0n)
    )
      return null;
    const start: number = axis === "hips" ? 9 : 15;
    const x: bigint = grid[start]! - grid[start + 3]!;
    const z: bigint = grid[start + 2]! - grid[start + 5]!;
    const length: bigint = x * x + z * z;
    if (!length) return null;
    const height: bigint = midline === "torso" ? torso : 1n;
    const width: bigint = factor * length * height;
    for (const sign of [1n, -1n])
      planes.push(corners((i: number): bigint => {
        const rise: bigint = midline === "torso" ? 2n * grid[i + 1]! - hip : 0n;
        function offset(d: number): bigint {
          const base: bigint = grid[9 + d]! + grid[12 + d]!;
          return (2n * grid[i + d]! - base) * height - rise * (grid[15 + d]! + grid[18 + d]! - base);
        }
        return width + sign * unit * (x * offset(0) + z * offset(2));
      }));
  }
  return planes;
}

type Point = readonly [bigint, bigint, bigint];

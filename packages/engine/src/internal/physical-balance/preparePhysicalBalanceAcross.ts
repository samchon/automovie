import type { IAutoMoviePhysicalSupportPatch, IAutoMovieVector3 } from "@automovie/interface";
import { subtract } from "../vectors/vector3";

export function preparePhysicalBalanceAcross(
  chosen: IAutoMoviePhysicalSupportPatch,
  centroid: IAutoMovieVector3,
): (other: IAutoMoviePhysicalSupportPatch) => number {
  const a: IAutoMovieVector3 = subtract(
    chosen.position,
    centroid,
  );
  const length: number = Math.hypot(a.x, a.z);
  return (other: IAutoMoviePhysicalSupportPatch): number => {
    const b: IAutoMovieVector3 = subtract(
      other.position,
      centroid,
    );
    const lengths: number = length * Math.hypot(b.x, b.z);
    return lengths > 0 ? (a.x * b.x + a.z * b.z) / lengths : 1;
  };
}

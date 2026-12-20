import type {
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { jointChartIndices } from "./jointChartIndices";
import { jointChartMatrix } from "./jointChartMatrix";

/**
 * Prepare the three angles of a rotation in the order's chart, by Shoemake's
 * decomposition (1994, Graphics Gems IV).
 */
export function prepareJointChartAngles(
  order: readonly IAutoMoviePhysicalJointAxis["axis"][],
): (rotation: IAutoMovieQuaternion) => number[] {
  const [i, j, k]: number[] = jointChartIndices(order);
  const s: number = (j! - i! + 3) % 3 === 1 ? 1 : -1;
  return (rotation: IAutoMovieQuaternion): number[] => {
    const m: number[][] = jointChartMatrix(rotation);
    const sine: number = Math.max(-1, Math.min(1, s * m[i!]![k!]!));
    const b: number = Math.asin(sine);
    const cosine: number = Math.sqrt(
      m[i!]![i!]! * m[i!]![i!]! + m[i!]![j!]! * m[i!]![j!]!,
    );
    if (cosine > 1e-12)
      return [
        Math.atan2(-s * m[j!]![k!]!, m[k!]![k!]!),
        b,
        Math.atan2(-s * m[i!]![j!]!, m[i!]![i!]!),
      ];
    return [Math.atan2(s * m[k!]![j!]!, m[j!]![j!]!), b, 0];
  };
}

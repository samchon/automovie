import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieExportObservation,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
} from "@automovie/interface";

/**
 * Brings the rotation of a transform to unit length.
 *
 * A division by the length changes no angle, so nothing is lost. A length that
 * misses one by more than 2^-20, above the drift of a chain of binary32 products,
 * gives a note for the report.
 *
 * @returns `null` if the rotation has no direction.
 */
export function levelGltfTransform(
  transform: IAutoMovieTransform,
): { transform: IAutoMovieTransform; notes: IAutoMovieExportObservation[] } | null {
  const { x, y, z, w }: IAutoMovieQuaternion = transform.rotation;
  const length: number = AutoMovieGeometryMath.hypot(x, y, z, w);
  const directed: boolean = length > 0 && length < Infinity;
  if (!directed) return null;
  if (length === 1) return { transform, notes: [] };
  return {
    transform: {
      ...transform,
      rotation: { x: x / length, y: y / length, z: z / length, w: w / length },
    },
    notes:
      Math.abs(length - 1) <= 1 / (1 << 20)
        ? []
        : [
            {
              type: "measured",
              metric: "angle-rad",
              maximum: 0,
              bound: 0,
              witness: ["rotation", "length", String(length)],
            },
          ],
  };
}

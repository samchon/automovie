import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { dividesBinary64 } from "./dividesBinary64";

/**
 * Read the transfer jet of two angle maps sharing an endpoint.
 *
 * The common square-root factor cancels; absent where the root ratio
 * overflows. `common`, `other` and `reach` are the station's distances from
 * the shared, source-other and target-other endpoints; `shift` is target
 * less source other endpoint.
 */
export function transferSharedAngleJet(
  common: number,
  other: number,
  reach: number,
  shift: number,
): [number, number] | null {
  if (other <= 0 || reach < 0 || common < 0) return null;
  const root: number = Math.sqrt(other);
  if (!dividesBinary64(Math.sqrt(reach), root)) return null;
  if (common === 0) return [Math.sqrt(reach) / root, 0];
  if (
    !dividesBinary64(shift, other) ||
    !dividesBinary64(Math.sqrt(common), root)
  )
    return null;
  const ratio: number = shift / other / 2;
  const roots: number = Math.sqrt(common) / root;
  if (!AutoMovieGeometryMath.fitsBinary64Product(ratio, roots)) return null;
  return [Math.sqrt(reach) / root, ratio * roots];
}

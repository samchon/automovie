import type {
  IAutoMovieHumanF1NativeLaw,
} from "../../native-body/f1-contracts/IAutoMovieHumanF1NativeLaw";
import "../../native-body/f1/AutoMovieHumanF1NativeSites";

/**
 * Exact zero-edit identity, preserving the native law's unchanged-control
 * branch.
 */
export function humanF1NativeCalibrationSame(
  a: IAutoMovieHumanF1NativeLaw.ISize,
  b: IAutoMovieHumanF1NativeLaw.ISize,
): boolean {
  return a.depth === b.depth && a.breadth === b.breadth;
}

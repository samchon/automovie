import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieViewJointedPath } from "../../../geometry/solid/IAutoMovieViewJointedPath";
import { AutoMovieGeometryViewJointedPath } from "../../../geometry/surface/AutoMovieGeometryViewJointedPath";
import { admitStartDirection } from "./admitStartDirection";
import { placeRuns } from "./placeRuns";
import { refuseZeroDirection } from "./refuseZeroDirection";

/**
 * Jointed axis: straight segments turning at each interior centre.
 *
 * Each turn runs about the segments' common normal by a quintic smoothstep.
 */
export function jointed(
  centres: readonly AutoMovieVector3Tuple[],
  halves: readonly number[],
  up: AutoMovieVector3Tuple,
): IAutoMovieResult<IAutoMovieViewAxis.IAxis, IAutoMovieGeometryError, null> {
  const path: IAutoMovieResult<IAutoMovieViewJointedPath.IPath, IAutoMovieGeometryError, null> =
    AutoMovieGeometryViewJointedPath.prepare(centres, halves);
  // The direction's length is its own fault; squaring it needs the first segment.
  if (!path.success)
    return {
      ...path,
      errors: [...path.errors, ...(refuseZeroDirection("up", up)?.errors ?? [])],
    };
  const admitted: IAutoMovieViewJointedPath.IPath = path.value;
  const { directions, turns } = admitted;
  const first: IAutoMovieResult<AutoMovieVector3Tuple, IAutoMovieGeometryError, null> =
    admitStartDirection("up", up, directions[0]!);
  if (!first.success) return first;

  /** Stations where a straight run gives way to a turn and where the next one takes over. */
  function marks(): number[] {
    const runs: IAutoMovieViewAxis.IRun[] = placeRuns(admitted);
    return runs.slice(1).flatMap((after, i) => {
      const { end } = runs[i]!;
      return after.start > end ? [end, after.start] : [];
    });
  }
  return {
    success: true,
    value: {
      ...AutoMovieGeometryViewJointedPath.create(
        centres[0]!,
        directions[0]!,
        first.value,
        turns,
      ),
      marks,
    },
  };
}

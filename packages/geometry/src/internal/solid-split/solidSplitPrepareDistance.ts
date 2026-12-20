import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieGeometrySolidSplit } from "../../geometry/solid/AutoMovieGeometrySolidSplit";
import {
  addMotionKeyFractions,
  multiplyMotionKeyFractions,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { SolidSplitScalar } from "./SolidSplitScalar";

/** Classify each source vertex without rounding the plane's side predicate. */
export function solidSplitPrepareDistance(
  plane: AutoMovieGeometrySolidSplit.IPlane,
): (point: IAutoMovieVector3) => SolidSplitScalar {
  const { origin, normal } = plane;
  const nx: SolidSplitScalar = toMotionKeyFraction(normal.x);
  const ny: SolidSplitScalar = toMotionKeyFraction(normal.y);
  const nz: SolidSplitScalar = toMotionKeyFraction(normal.z);
  const offset: SolidSplitScalar = dot(origin);
  function dot(point: IAutoMovieVector3): SolidSplitScalar {
    return addMotionKeyFractions(
      addMotionKeyFractions(
        multiplyMotionKeyFractions(nx, toMotionKeyFraction(point.x)),
        multiplyMotionKeyFractions(ny, toMotionKeyFraction(point.y)),
      ),
      multiplyMotionKeyFractions(nz, toMotionKeyFraction(point.z)),
    );
  }
  return (point: IAutoMovieVector3): SolidSplitScalar => subtractMotionKeyFractions(
    dot(point),
    offset,
  );
}

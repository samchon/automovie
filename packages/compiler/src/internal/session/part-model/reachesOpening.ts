import {
  AutoMovieGeometryRigidTransform,
  type IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { rigidFrame } from "../../rig-reading/rigidFrame";
import type { IBoundedSolid } from "./IBoundedSolid";

/** Tell whether the bounds of a pre-prepared solid in the world reach into the hole that an opening cuts. */
export function reachesOpening(
  {
    worldFrame,
    wallThickness,
    cut,
  }: Pick<
    IAutoMovieGeometryPartSpaceCompiled.IOpening,
    "worldFrame" | "wallThickness" | "cut"
  >,
): (item: IBoundedSolid<IAutoMoviePhysicalShape>) => boolean {
  const toWall = AutoMovieGeometryRigidTransform.inverse(rigidFrame(worldFrame));
  const across: readonly number[] = cut.map(([x]) => x);
  const up: readonly number[] = cut.map(([, y]) => y);
  const [left, right] = [Math.min(...across), Math.max(...across)];
  const [bottom, top] = [Math.min(...up), Math.max(...up)];
  return ({ bounds }) => {
    const { min, max } = bounds(toWall);
    return (
      min.x < right &&
      max.x > left &&
      min.y < top &&
      max.y > bottom &&
      min.z < wallThickness / 2 &&
      max.z > -wallThickness / 2
    );
  };
}

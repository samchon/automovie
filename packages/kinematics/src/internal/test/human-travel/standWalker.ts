import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IStanceMeasure } from "../../human-support/IStanceMeasure";
import { measureStance } from "../../human-support/measureStance";
import { WALKER } from "./WALKER";

/** Measure the test walker at rest on a root. */
export function standWalker(
  root: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() },
): IStanceMeasure {
  return measureStance({ rig: WALKER, root, bones: WALKER.resolve!({ skeleton: "walker", root: null, joints: [] }) })!;
}

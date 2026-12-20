import type {
  IAutoMovieModelProducts, IAutoMovieTransform, IAutoMovieVector3,
} from "@automovie/interface";

import { boundRotatedPhysicalBox } from "../physical-bounds/boundRotatedPhysicalBox";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";

/** Project all eight corners through the placement using support along each world axis. */
export function placedExtent(
  box: IAutoMovieModelProducts.IExtent,
  frame: IAutoMovieTransform,
): IAutoMovieModelProducts.IExtent {
  const center: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const half: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const axis of ["x", "y", "z"] as const) {
    const low: number = box.min[axis];
    const high: number = box.max[axis];
    if (!(low <= high && Number.isFinite(low) && Number.isFinite(high)))
      throw new RangeError("A placement needs finite ordered rest bounds");
    center[axis] = (low / 2 + high / 2) * frame.scale[axis];
    half[axis] = (high / 2 - low / 2) * Math.abs(frame.scale[axis]);
  }
  const world: IAutoMovieVector3 = preparePoint({
    position: frame.translation, rotation: frame.rotation,
  })(center);
  return boundRotatedPhysicalBox(world, frame.rotation, half);
}

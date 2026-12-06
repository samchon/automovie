import type { IAutoMovieSolidBlockQuery } from "@automovie/interface";
import { dot } from "../vectors/vector3/dot";
import { length } from "../vectors/vector3/length";
import { PLANE_EPSILON } from "./PLANE_EPSILON";

export function solidBlocksRay(
  props: IAutoMovieSolidBlockQuery.IProps,
): boolean {
  let enter: number = 0;
  let exit: number = props.maxDistance;
  for (const plane of props.planes) {
    const denominator: number = dot(
      plane.normal,
      props.direction,
    );
    const distance: number =
      plane.offset - dot(plane.normal, props.origin);
    if (Math.abs(denominator) <= PLANE_EPSILON * length(plane.normal)) {
      // Parallel to this face: either forever inside it, or forever outside.
      if (distance < 0) return false;
      continue;
    }
    const parameter: number = distance / denominator;
    if (denominator > 0) exit = Math.min(exit, parameter);
    else enter = Math.max(enter, parameter);
    if (enter > exit) return false;
  }
  return exit > 0;
}

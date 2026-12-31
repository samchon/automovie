import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";

import { HUMAN_SKIN_RIGHT } from "./HUMAN_SKIN_RIGHT";

/** Check whether `right` is the exact `HUMAN_SKIN_RIGHT`-reflected twin of `left` with identical sketches and widths. */
export function areReflectedSubtrees(
  left: AutoMovieGeometryLoftAssembly.INode,
  right: AutoMovieGeometryLoftAssembly.INode,
): boolean {
  if (left.type !== right.type) return false;
  if (left.type === "part" && right.type === "part") {
    return (
      left.sketch === right.sketch &&
      (left.places?.length ?? 0) === 0 &&
      right.places?.length === 1 &&
      right.places[0] === HUMAN_SKIN_RIGHT
    );
  }
  if (left.type !== "part" && right.type !== "part") {
    return (
      left.radius === right.radius &&
      left.detail === right.detail &&
      left.children.length === right.children.length &&
      left.children.every((child, i) => areReflectedSubtrees(child, right.children[i]!))
    );
  }
  return false;
}

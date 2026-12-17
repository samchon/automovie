import type {
  IAutoMoviePanelValue,
  IAutoMoviePlanarPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareSortedPlanarHull } from "../../convex-hull/prepareSortedPlanarHull";
import { modelRestParts } from "../../model-rest-geometry/modelRestParts";
import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import { measureEnvironmentGap } from "../measureEnvironmentGap";
import type { IBuildingFill } from "./IBuildingFill";
import type { IBuildingLeaf } from "./IBuildingLeaf";
import { poseBuildingLeaves } from "./poseBuildingLeaves";

/**
 * Whether the leaves leave a clear passage free at the given travels.
 *
 * Each leaf counts as the convex plan of its corners. One that lies wholly above
 * or below the passage does not block it.
 *
 * @param leaves The leaves, each after the one that carries it.
 * @param values Their travels, radians or metres.
 * @param clear The clear passage.
 * @param depth Thickness of the wall, metres.
 */
export function passBuildingFill(
  leaves: readonly IBuildingLeaf[],
  values: readonly IAutoMoviePanelValue[],
  clear: IBuildingFill.IClear,
  depth: number,
): boolean {
  const { center, foot, width, height } = clear;
  const way: IAutoMoviePlanarPoint[] = [
    { x: center - width / 2, y: -depth / 2 },
    { x: center + width / 2, y: -depth / 2 },
    { x: center + width / 2, y: depth / 2 },
    { x: center - width / 2, y: depth / 2 },
  ];
  const frames = poseBuildingLeaves(leaves, values);
  for (const { joint, model } of leaves) {
    const { translation, rotation } = frames.get(joint)!;
    const corners: IAutoMovieVector3[] = modelRestParts(model)
      .flatMap(({ points }): IAutoMovieVector3[] => points)
      .map(preparePoint({ position: translation, rotation }));
    const heights: number[] = corners.map(({ y }): number => y);
    const low: number = heights.reduce((a, b): number => Math.min(a, b));
    const high: number = heights.reduce((a, b): number => Math.max(a, b));
    if (
      low >= foot + height - ENVIRONMENT_TOUCH ||
      high <= foot + ENVIRONMENT_TOUCH
    )
      continue;
    const plan: IAutoMoviePlanarPoint[] = prepareSortedPlanarHull("x", "z")(
      corners.sort((a, b): number => a.x - b.x || a.z - b.z),
    ).map(({ x, z }): IAutoMoviePlanarPoint => ({ x, y: z }));
    if (measureEnvironmentGap(plan, way) < -ENVIRONMENT_TOUCH) return false;
  }
  return true;
}

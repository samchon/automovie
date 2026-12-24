import { AutoMovieGeometryPlanarAreaOperations } from "../../operations/AutoMovieGeometryPlanarAreaOperations";
import { AutoMovieGeometryPlanarIntersectionOperations } from "../../operations/AutoMovieGeometryPlanarIntersectionOperations";
import {
  type AutoMovieVector2Tuple,
  IAutoMovieAffordance,
  IAutoMovieVector3,
  type IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";

const measureTuplePlanarArea = AutoMovieGeometryPlanarAreaOperations.measureTuplePlanarArea;
const tupleSegmentsMeet = AutoMovieGeometryPlanarIntersectionOperations.tupleSegmentsMeet;

/**
 * Admit a surface's drawable outline: on a sized `surface`, at least three
 * XZ points inside its rectangle, positive area, and no two non-adjacent
 * edges meeting.
 */
export function validateOutline(
  affordance: IAutoMovieAffordance,
  outline: IAutoMovieVector3[],
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  if (
    affordance.kind !== "surface" ||
    affordance.width === undefined ||
    affordance.depth === undefined
  ) {
    collector.push(
      "type",
      path,
      "only a `surface` with a width and depth carries an outline",
      outline,
    );
    return;
  }
  if (outline.length < 3) {
    collector.push(
      "type",
      path,
      `an outline needs at least 3 points, but had ${outline.length}`,
      outline.length,
    );
    return;
  }
  const halfWidth: number = affordance.width / 2;
  const halfDepth: number = affordance.depth / 2;
  let inside: boolean = true;
  outline.forEach((point: IAutoMovieVector3, i: number): void => {
    for (const [axis, half] of [
      ["x", halfWidth],
      ["z", halfDepth],
    ] as const)
      if (Math.abs(point[axis]) > half + weldDistance(half)) {
        inside = false;
        collector.push(
          "range",
          `${path}[${i}].${axis}`,
          `an outline ${axis} must be within ±${half} m of the frame, but was ${point[axis]}`,
          point[axis],
        );
      }
  });
  if (!inside) return;
  const n: number = outline.length;
  const plan: AutoMovieVector2Tuple[] = outline.map(
    ({ x, z }: IAutoMovieVector3): AutoMovieVector2Tuple => [x, z],
  );
  if (measureTuplePlanarArea(plan) === 0) {
    collector.push("type", path, "an outline encloses no area", outline);
    return;
  }
  for (let i: number = 0; i < n; ++i)
    for (let j: number = i + 2; j < n; ++j) {
      if (i === 0 && j === n - 1) continue;
      if (
        tupleSegmentsMeet(
          plan[i]!,
          plan[i + 1]!,
          plan[j]!,
          plan[(j + 1) % n]!,
        )
      ) {
        collector.push(
          "type",
          path,
          `an outline must be simple, but its edges ${i} and ${j} meet`,
          outline,
        );
        return;
      }
    }
}

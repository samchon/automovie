import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
} from "@automovie/interface";

import { readHumanArmObstacleBones } from "../../arm-clearance/obstacles/readHumanArmObstacleBones";
import { prepareHumanShapeFraming } from "../../pose-clearance/prepareHumanShapeFraming";

/** A collider's immutable geometry, independent of the bone that poses it. */
type Shape = IAutoMovieMotionHumanColliders.IPlaced["shapes"][number];

/** Bind the trunk and potential opposite arm once per solve reader. */
export function prepareHumanArmObstacleShapes(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): ReadonlyMap<Shape, ReturnType<typeof prepareObstacleShape>> {
  const bones: readonly string[] =
    readHumanArmObstacleBones([side === "left" ? "right" : "left"]);
  const readers: Map<Shape, ReturnType<typeof prepareObstacleShape>> = new Map();
  for (const segment of body.colliders.segments) {
    if (!bones.includes(segment.bone)) continue;
    for (const shape of segment.shapes)
      if (!readers.has(shape)) readers.set(shape, prepareObstacleShape(shape));
  }
  return readers;
}

/** Share shape-local readers while evaluating every pose in its own frame. */
export function prepareObstacleShape(
  shape: Shape,
): {
  frame: ReturnType<typeof prepareHumanShapeFraming>;
  distance: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance>;
} {
  return {
    frame: prepareHumanShapeFraming(shape),
    distance: AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape),
  };
}

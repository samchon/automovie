import { AutoMovieEnginePhysics, AutoMovieEnginePlanarHull } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionObstacleAperture,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "../../perform/AutoMovieMotionHumanObject";
import { HUMAN_OBSTACLE_ROUND_TOLERANCE } from "./HUMAN_OBSTACLE_ROUND_TOLERANCE";

/** Prepare a placed obstacle footprint from the model's supported colliders and openings. */
export function prepareHumanObstacleObject(
  subject: string,
  model: IAutoMovieMotionHumanObject.IModel,
): (
  placement: IAutoMovieMotionHumanObject.IPlacement,
) => IAutoMovieMotionHumanObstacle {
  const shapes: IAutoMoviePhysicalShape[] = model.shapes?.() ?? [];
  if (shapes.length === 0)
    throw new Error(
      `The object ${subject} has no colliders, so nothing says where its solid stands: give it shapes, or state it as a wall`,
    );
  const apertures: ReturnType<
    typeof AutoMovieMotionHumanObject.prepareApertures
  > = AutoMovieMotionHumanObject.prepareApertures(model);
  const frame: ReturnType<typeof AutoMovieMotionHumanObject.prepareFrame> =
    AutoMovieMotionHumanObject.prepareFrame();
  const vertices: ReturnType<typeof AutoMovieEnginePlanarHull.prepareVertices<"x", "z">> =
    AutoMovieEnginePlanarHull.prepareVertices("x", "z");
  const colliders = shapes.map((shape: IAutoMoviePhysicalShape) => ({
    kind: shape.kind,
    bounds: AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape),
    solid: AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape),
  }));
  return (
    placement: IAutoMovieMotionHumanObject.IPlacement,
  ): IAutoMovieMotionHumanObstacle => {
    const placed: IAutoMovieRigidTransform = frame(placement);
    const corners: IAutoMovieVector3[] = [];
    let bottom: number = Infinity;
    let top: number = -Infinity;
    for (const { kind, bounds: boundsOf, solid: solidOf } of colliders) {
      const bounds: IObjectBounds = boundsOf(placed);
      bottom = Math.min(bottom, bounds.min.y);
      top = Math.max(top, bounds.max.y);
      const solid: ReturnType<typeof solidOf> = solidOf(placed);
      for (const point of solid.points) {
        if (kind === "sphere" || kind === "capsule")
          createHumanObstacleDisc(corners, point, solid.radius);
        else corners.push(point);
      }
    }
    const footprint: IAutoMovieVector3[] = createHumanObstacleHull(vertices, corners);
    if (footprint.length < 3)
      throw new Error(
        `The object ${subject}'s colliders cover no area of the floor plan, so they stand in no path's way`,
      );
    const openings: IAutoMovieMotionObstacleAperture[] =
      apertures(placement);
    return {
      subject,
      footprint,
      bottom,
      top,
      ...(openings.length === 0 ? {} : { apertures: openings }),
    };
  };
}

/**
 * Adds the corners of the regular polygon whose edges touch a ball's disc on
 * the floor plan, with enough sides that they stand within `ROUND` of it.
 */
function createHumanObstacleDisc(
  out: IAutoMovieVector3[],
  centre: IAutoMovieVector3,
  radius: number,
): void {
  const sides: number = Math.max(
    3,
    Math.ceil(Math.PI / Math.acos(radius / (radius + HUMAN_OBSTACLE_ROUND_TOLERANCE))),
  );
  const reach: number = radius / Math.cos(Math.PI / sides);
  for (let k: number = 0; k < sides; k++) {
    const angle: number = (2 * Math.PI * k) / sides;
    out.push({
      x: centre.x + reach * Math.cos(angle),
      y: 0,
      z: centre.z + reach * Math.sin(angle),
    });
  }
}

/**
 * The convex hull of points on the floor plan, its corners in order with none
 * on a straight run (Andrew's monotone chain); `y` is 0.
 */
function createHumanObstacleHull(
  vertices: ReturnType<typeof AutoMovieEnginePlanarHull.prepareVertices<"x", "z">>,
  points: readonly IAutoMovieVector3[],
): IAutoMovieVector3[] {
  if (points.length < 3) return [];
  return vertices(points).map(
    (point: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: point.x,
      y: 0,
      z: point.z,
    }),
  );
}

/**
 * The record of `IObjectBounds`'s site.
 */
type IObjectBounds = { min: IAutoMovieVector3; max: IAutoMovieVector3 };

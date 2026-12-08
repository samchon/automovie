import {
  AutoMovieEngineHumanoidSurfaceRays,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { OfReadSide } from "./OfReadSide";
import { shapePoints } from "./shapePoints";

/**
 * A foot's outline on its sole: the corners of the outline of the foot's
 * colliders, and the toes' when the profile jointed them, seen from below at
 * rest and laid on the sole's plane, each riding its bone. A foot flat on the
 * floor stands on this outline; one turned about its heel or its ball lifts the
 * part of it away from the pivot. `HumanFoot` reads it for the base of support
 * and a placed foot's sole.
 *
 * At rest each collider gives its points: a hull its vertices, a box its
 * corners, a sphere or a capsule the points of its horizontal circles every
 * 22.5 degrees, all on the shape, so the outline never reaches past it. Each
 * bone's points are dropped to the height of the sole sockets and reduced to
 * the corners of their convex hull in the horizontal plane.
 * Parameter body: The body.
 * Parameter side: The foot.
 * Returns: The outline's corners as frames on the foot's bones.
 */
export function HumanFootOutline(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): readonly IAutoMovieHumanoidSurfaces.IFrame[] {
  const tools: ReturnType<
    typeof AutoMovieEngineHumanoidSurfaceRays.prepareTools
  > = AutoMovieEngineHumanoidSurfaceRays.prepareTools(
    body.skeleton,
    body.profile,
  );
  const Side: OfReadSide = side === "left" ? "Left" : "Right";
  const heel: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.sockets[`heel${Side}`];
  const floor: number =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
      heel,
    )(tools.at(heel.bone)).y;
  const out: IAutoMovieHumanoidSurfaces.IFrame[] = [];
  const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    AutoMovieEngineMath.prepareConvexHull2D();
  for (const bone of [`${side}Foot`, `${side}Toes`] as const) {
    const segment: IAutoMoviePhysicalSegment | undefined =
      body.profile.segments.find(
        (x: IAutoMoviePhysicalSegment): boolean => x.bone === bone,
      );
    if (segment === undefined) continue;
    const points: IAutoMovieVector3[] = segment.shapes.flatMap(
      (shape: IAutoMoviePhysicalShape): IAutoMovieVector3[] =>
        shapePoints(segment.neutral, shape).map(
          (p: IAutoMovieVector3): IAutoMovieVector3 => ({
            ...p,
            y: floor,
          }),
        ),
    );
    for (const corner of hullOf(points))
      out.push(
        tools.local(bone, corner, { x: 0, y: -1, z: 0 }, { x: 0, y: 0, z: 1 }),
      );
  }
  return out;
}

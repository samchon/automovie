import type {
  IAutoMovieBoundaryWallCut,
  IAutoMovieBuiltBoundary,
  IAutoMovieBuiltEnvironment,
  IAutoMovieWallOpening,
} from "@automovie/interface";
import { outlineHull } from "../planar-outline/outlineHull";
import { polygonBounds } from "../planar-outline/polygonBounds";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { add } from "../vectors/vector3/add";
import type {
  IBuiltBoundaryWallCutBounds,
} from "./IBuiltBoundaryWallCutBounds";

export function boundaryWallCut(
  environment: IAutoMovieBuiltEnvironment,
  boundaryId: string,
): IAutoMovieBoundaryWallCut {
  const boundary: IAutoMovieBuiltBoundary | undefined =
    environment.boundaries.find(
      (candidate: IAutoMovieBuiltBoundary): boolean =>
        candidate.id === boundaryId,
    );
  if (boundary === undefined)
    throw new Error(
      `built environment "${environment.id}" has no boundary "${boundaryId}"`,
    );
  const face: IAutoMovieBuiltBoundary["face"] = boundary.face;
  if (face === undefined)
    throw new Error(
      `boundary "${boundaryId}" of built environment "${environment.id}" declares no face to cut`,
    );
  const bounds: IBuiltBoundaryWallCutBounds = polygonBounds(
    face.outline,
  );
  const openings: IAutoMovieWallOpening[] = [];
  for (const opening of environment.openings) {
    if (opening.boundary !== boundaryId || opening.profile === undefined)
      continue;
    const hole: IBuiltBoundaryWallCutBounds = polygonBounds(
      outlineHull(opening.profile),
    );
    openings.push({
      id: opening.id,
      x: hole.min.x - bounds.min.x,
      y: hole.min.y - bounds.min.y,
      width: hole.max.x - hole.min.x,
      height: hole.max.y - hole.min.y,
    });
  }
  return {
    width: bounds.max.x - bounds.min.x,
    height: bounds.max.y - bounds.min.y,
    depth: face.thickness,
    origin: add(
      face.origin,
      rotateVector(face.rotation, {
        x: (bounds.min.x + bounds.max.x) / 2,
        y: (bounds.min.y + bounds.max.y) / 2,
        z: 0,
      }),
    ),
    rotation: face.rotation,
    openings,
  };
}

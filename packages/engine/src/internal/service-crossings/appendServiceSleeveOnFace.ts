import {
  type IAutoMovieBuiltEnvironment,
  IAutoMovieServicePenetration,
  type IAutoMovieViolationAppendSink,
  IAutoMovieBuiltBoundary,
  IAutoMovieBoundaryFace,
  IAutoMovieVector3,
  IAutoMoviePlanarPoint,
  IAutoMovieBuiltOpening,
} from "@automovie/interface";
import {
  AutoMovieEnginePlanarGeometry,
} from "../../architecture/AutoMovieEnginePlanarGeometry";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import {
  AutoMovieEngineServiceEpsilon,
} from "../../service/AutoMovieEngineServiceEpsilon";

/** Check the placement and footprint of a penetration sleeve. */
export function appendServiceSleeveOnFace(
  environment: IAutoMovieBuiltEnvironment,
  sleeve: IAutoMovieServicePenetration,
  path: string,
  out: IAutoMovieViolationAppendSink,
): void {
  const boundary: IAutoMovieBuiltBoundary | undefined =
    environment.boundaries.find(
      (candidate: IAutoMovieBuiltBoundary): boolean =>
        candidate.id === sleeve.boundary,
    );
  const face: IAutoMovieBoundaryFace | undefined = boundary?.face;
  if (face === undefined) return;
  if (sleeve.radius <= 0) return;

  const offset: IAppendServiceSleeveOnFaceOffset = {
    x: sleeve.position.x - face.origin.x,
    y: sleeve.position.y - face.origin.y,
    z: sleeve.position.z - face.origin.z,
  };
  const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(face.rotation),
    offset,
  );
  if (Math.abs(local.z) > face.thickness / 2 + AutoMovieEngineServiceEpsilon)
    out.push(
      "range",
      `${path}.position`,
      `penetration "${sleeve.id}" stands ${Math.abs(local.z)} m off the face of boundary "${sleeve.boundary}", which is only ${face.thickness} m thick`,
      sleeve.position,
      Math.abs(local.z) - face.thickness / 2,
    );

  const corners: IAutoMoviePlanarPoint[] = sleeveCorners(
    local,
    sleeve.radius,
  );
  if (!AutoMovieEnginePlanarGeometry.polygonInside(corners, face.outline))
    out.push(
      "type",
      `${path}.position`,
      `penetration "${sleeve.id}" is not wholly inside the face of boundary "${sleeve.boundary}"`,
      sleeve.position,
    );

  if (sleeve.opening === null) return;
  const opening: IAutoMovieBuiltOpening | undefined = environment.openings.find(
    (candidate: IAutoMovieBuiltOpening): boolean =>
      candidate.id === sleeve.opening,
  );
  if (opening === undefined || opening.boundary !== sleeve.boundary) return;
  if (opening.profile === undefined) return;
  if (!AutoMovieEnginePlanarGeometry.polygonInside(corners, AutoMovieEnginePlanarGeometry.outlineHull(opening.profile)))
    out.push(
      "type",
      `${path}.opening`,
      `penetration "${sleeve.id}" does not pass through the void of opening "${sleeve.opening}"`,
      sleeve.position,
    );
}

/**
 * The four corners of the square bounding a sleeve in its face's own frame.
 */
function sleeveCorners(
  local: ISleeveCornersLocal,
  radius: number,
): IAutoMoviePlanarPoint[] {
  return [
    { x: local.x - radius, y: local.y - radius },
    { x: local.x + radius, y: local.y - radius },
    { x: local.x + radius, y: local.y + radius },
    { x: local.x - radius, y: local.y + radius },
  ];
}

interface IAppendServiceSleeveOnFaceOffset {
  x: number;
  y: number;
  z: number;
}

interface ISleeveCornersLocal {
  x: number;
  y: number;
}

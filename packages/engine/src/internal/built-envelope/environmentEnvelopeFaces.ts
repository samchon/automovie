import type {
  IAutoMovieBuiltBoundary,
  IAutoMovieBuiltEnvelopeFace,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltSpace,
  IAutoMoviePlanarPoint,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieEngineEnvelopeFacadeLimit,
} from "../../architecture/AutoMovieEngineEnvelopeFacadeLimit";
import { PROBE_METERS } from "../built-space-observation/PROBE_METERS";
import { outlineCentroid } from "../planar-outline/outlineCentroid";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { add } from "../vectors/vector3/add";
import { normalize } from "../vectors/vector3/normalize";
import { scale } from "../vectors/vector3/scale";
import { environmentBuildingOfSpace } from "./environmentBuildingOfSpace";
import { placeOnFace } from "./placeOnFace";
import { builtSpaceContainsPoint } from "../built-space-volume/builtSpaceContainsPoint";

export function environmentEnvelopeFaces(
  environment: IAutoMovieBuiltEnvironment,
): IAutoMovieBuiltEnvelopeFace[] {
  const faces: IAutoMovieBuiltEnvelopeFace[] = [];
  for (const boundary of environment.boundaries) {
    const face: IAutoMovieBuiltBoundary["face"] = boundary.face;
    if (face === undefined || boundary.spaces.length !== 1) continue;
    const space: IAutoMovieBuiltSpace | undefined = environment.spaces.find(
      (candidate: IAutoMovieBuiltSpace): boolean =>
        candidate.id === boundary.spaces[0]!,
    );
    if (space === undefined) continue;
    const centroid: IAutoMovieVector3 = placeOnFace(
      face,
      outlineCentroid(face.outline),
    );
    const authored: IAutoMovieVector3 = normalize(
      rotateVector(face.rotation, {
        x: 0,
        y: 0,
        z: 1,
      }),
    );
    const normal: IAutoMovieVector3 = builtSpaceContainsPoint(
      space,
      add(
        centroid,
        scale(
          authored,
          PROBE_METERS,
        ),
      ),
    )
      ? scale(authored, -1)
      : authored;
    const building: string = environmentBuildingOfSpace(
      environment,
      space.id,
    );
    faces.push({
      boundary: boundary.id,
      building,
      space: space.id,
      kind: boundary.kind,
      aspect:
        normal.y > AutoMovieEngineEnvelopeFacadeLimit
          ? "roof"
          : normal.y < -AutoMovieEngineEnvelopeFacadeLimit
            ? "underside"
            : "facade",
      normal,
      centroid,
      vertices: face.outline.map(
        (point: IAutoMoviePlanarPoint): IAutoMovieVector3 =>
          placeOnFace(face, point),
      ),
      thickness: face.thickness,
    });
  }
  return faces.sort(
    (
      left: IAutoMovieBuiltEnvelopeFace,
      right: IAutoMovieBuiltEnvelopeFace,
    ): number => compareCodeUnits(left.boundary, right.boundary),
  );
}

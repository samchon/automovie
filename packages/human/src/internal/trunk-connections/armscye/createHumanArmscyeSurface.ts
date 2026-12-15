import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import type { AutoMovieHumanLandmarkSurface } from "../../../generation/body/measurement/AutoMovieHumanLandmarkSurface";
import { humanLandmarkSurfaceCreate } from "../../body-surface/landmark-surface/humanLandmarkSurfaceCreate";

/**
 * Construct the dividing armscye landmark surface between trunk and +Z arm by
 * transporting thorax-frame shoulder/axilla landmarks into the figure frame
 * and passing them through the glenohumeral dividing surface builder (`Derived`).
 *
 * @param thorax Person's thorax anatomical frame.
 * @param shoulder Glenohumeral joint centre in figure frame, mm.
 * @param elbow Elbow joint centre in figure frame, mm (identifies distal side).
 * @param landmarksThoraxMm Four or more armscye landmarks in thorax local coordinates, mm.
 * @returns Dividing landmark surface whose positive side faces the arm.
 */
export function createHumanArmscyeSurface(
  thorax: IAutoMovieHumanSegmentFrame,
  shoulder: Readonly<AutoMovieVector3Tuple>,
  elbow: Readonly<AutoMovieVector3Tuple>,
  landmarksThoraxMm: readonly AutoMovieVector3Tuple[],
): AutoMovieHumanLandmarkSurface.ISurface {
  if (landmarksThoraxMm.length < 3)
    throw new Error("armscye surface requires at least three landmarks");

  function toWorld(local: AutoMovieVector3Tuple): [number, number, number] {
    return [
      thorax.origin[0] +
        local[0] * thorax.axes[0][0] +
        local[1] * thorax.axes[1][0] +
        local[2] * thorax.axes[2][0],
      thorax.origin[1] +
        local[0] * thorax.axes[0][1] +
        local[1] * thorax.axes[1][1] +
        local[2] * thorax.axes[2][1],
      thorax.origin[2] +
        local[0] * thorax.axes[0][2] +
        local[1] * thorax.axes[1][2] +
        local[2] * thorax.axes[2][2],
    ];
  }

  return humanLandmarkSurfaceCreate(
    shoulder,
    landmarksThoraxMm.map(toWorld),
    elbow,
  );
}

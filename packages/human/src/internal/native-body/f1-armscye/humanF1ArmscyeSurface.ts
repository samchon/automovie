import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import type { AutoMovieHumanLandmarkSurface } from "../../../generation/AutoMovieHumanLandmarkSurface";
import { humanLandmarkSurfaceCreate } from "../../body-surface/landmark-surface/humanLandmarkSurfaceCreate";
import { HUMAN_F1_ARMSCYE_LANDMARKS_MM } from "./HUMAN_F1_ARMSCYE_LANDMARKS_MM";

/**
 * The surface that divides the shoulder's skin between the trunk and the +Z arm: through the four landmarks, about the shoulder
 * joint, its far side toward the elbow (`AutoMovieHumanLandmarkSurface`).
 *
 * @param thorax The thorax's frame at the person.
 * @param shoulder The glenohumeral centre, mm in the figure's frame.
 * @param elbow The elbow's centre, mm.
 *
 * @evidence contracts/development/implementation.md#principled-implementation Each landmark is carried from the thorax's frame to the figure's by the frame's origin and axes, and the surface is built about the shoulder joint as the fit's is.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One frame map and one construction.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No landmark is read from a mesh or moved by a tolerance; the surface's own refusals pass through.
 * @evidence contracts/development/implementation.md#efficient-algorithms Four points and one surface preparation.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work The returned surface serves every read of the loop.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Retains the surface's own closure only.
 * @evidence contracts/development/common.md#meaningful-documentation States frames and units.
 */
export function humanF1ArmscyeSurface(thorax: IAutoMovieHumanSegmentFrame, shoulder: Readonly<AutoMovieVector3Tuple>, elbow: Readonly<AutoMovieVector3Tuple>): AutoMovieHumanLandmarkSurface.ISurface {
  function world(local: readonly number[]): [number, number, number] {
    return [0, 1, 2].map(
      (k: number): number => thorax.origin[k]! + local[0]! * thorax.axes[0][k]! + local[1]! * thorax.axes[1][k]! + local[2]! * thorax.axes[2][k]!,
    ) as [number, number, number];
  }
  return humanLandmarkSurfaceCreate(
    shoulder,
    HUMAN_F1_ARMSCYE_LANDMARKS_MM.map(world),
    elbow,
  );
}

import type { IAutoMovieMotionHumanBody } from "@automovie/interface";
import { prepareHumanPlacedWrist } from "../../compose/internal/prepareHumanPlacedWrist";

/** Read the supported wrist height above a flat palm in metres. */
export function readGymnasticsWheelLaidHeight(body: IAutoMovieMotionHumanBody): number {
  return prepareHumanPlacedWrist(
    body,
    "left",
  )({
    point: { x: 0, y: 0, z: 0 },
    facing: { x: 0, y: -1, z: 0 },
    forward: { x: 0, y: 0, z: 1 },
  }).y;
}

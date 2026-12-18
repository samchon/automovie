import type {
  IAutoMovieEnvironmentRide,
  IAutoMovieModel,
} from "@automovie/interface";

import { formModelTrack } from "../../model-compiler/shapes/formModelTrack";
import { buildEnvironmentSolid } from "../buildEnvironmentSolid";

/**
 * The two rails, their tops on the path.
 *
 * `right` and `left` are the sides of who looks along the path, whose left is
 * `+X`.
 */
export function drawRideRails({
  path,
  rail,
}: Pick<IAutoMovieEnvironmentRide, "path" | "rail">): IAutoMovieModel {
  const { gauge, width, height, segments, finish } = rail;
  return buildEnvironmentSolid(
    "rails",
    "rails",
    finish,
    (
      [
        ["right", -gauge / 2],
        ["left", gauge / 2],
      ] as const
    ).map(([id, middle]) => ({
      id,
      geometry: formModelTrack({
        type: "track",
        path,
        section: [
          { x: middle - width / 2, y: -height },
          { x: middle + width / 2, y: -height },
          { x: middle + width / 2, y: 0 },
          { x: middle - width / 2, y: 0 },
        ],
        segments,
      }).drawn!,
      transform: null,
    })),
  );
}

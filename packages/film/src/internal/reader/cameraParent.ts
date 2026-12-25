import type { IAutoMovieEnvironmentAnchor } from "@automovie/interface";

import type { placementStations } from "../camera/placementStations";

export function cameraParent(
  input: ReturnType<typeof placementStations>[number],
): IAutoMovieEnvironmentAnchor["path"] | undefined {
  if (input.type === "group" && "type" in input.orientation)
    input = input.orientation;
  if (input.type === "aim") input = input.origin;
  return input.type === "fixed" ? input.anchor : undefined;
}

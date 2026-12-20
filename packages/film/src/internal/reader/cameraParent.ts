import type { IAutoMovieEnvironmentAnchor } from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";

export function cameraParent(input: IBinding["shot"]["placement"]): IAutoMovieEnvironmentAnchor["path"] | undefined {
  if (input.type === "group" && "type" in input.orientation) input = input.orientation;
  if (input.type === "aim") input = input.origin;
  return input.type === "fixed" ? input.anchor : undefined;
}

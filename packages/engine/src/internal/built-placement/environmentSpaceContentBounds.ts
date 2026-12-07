import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieSubjectBox,
} from "@automovie/interface";

import {
  environmentSpacesContentBounds,
} from "./environmentSpacesContentBounds";

export function environmentSpaceContentBounds(
  environment: IAutoMovieBuiltEnvironment,
  spaceId: string,
): IAutoMovieSubjectBox | null {
  return environmentSpacesContentBounds(environment, [spaceId]).get(spaceId) ?? null;
}

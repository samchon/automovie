import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieSubjectBox,
} from "@automovie/interface";

import { AutoMovieCoreFraming } from "../../film/AutoMovieCoreFraming";
import { environmentElementPartBounds } from "./environmentElementPartBounds";

export function environmentElementBounds(
  environment: IAutoMovieBuiltEnvironment,
  elementId: string,
): IAutoMovieSubjectBox | null {
  const parts: IAutoMovieSubjectBox[] | null =
    environmentElementPartBounds(environment, elementId);
  return parts === null
    ? null
    : AutoMovieCoreFraming.unionSubjectBoxes(parts);
}

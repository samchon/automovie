import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieSubjectBox,
} from "@automovie/interface";

import { AutoMovieEngineFraming } from "../../film/AutoMovieEngineFraming";
import { environmentElementPartBounds } from "./environmentElementPartBounds";

export function environmentElementBounds(
  environment: IAutoMovieBuiltEnvironment,
  elementId: string,
): IAutoMovieSubjectBox | null {
  const parts: IAutoMovieSubjectBox[] | null =
    environmentElementPartBounds(environment, elementId);
  return parts === null
    ? null
    : AutoMovieEngineFraming.unionSubjectBoxes(parts);
}

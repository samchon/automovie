import type {
  AutoMovieBodyRegion,
  IAutoMovieActionCall,
} from "@automovie/interface";

import { REGION_BY_GESTURE } from "./REGION_BY_GESTURE";
import { REGION_BY_VERB } from "./REGION_BY_VERB";

export function actionRegion(
  action: IAutoMovieActionCall,
): AutoMovieBodyRegion {
  return (
    action.region ??
    (action.verb === "gesture"
      ? REGION_BY_GESTURE[action.kind]
      : undefined) ??
    REGION_BY_VERB[action.verb] ??
    "fullBody"
  );
}

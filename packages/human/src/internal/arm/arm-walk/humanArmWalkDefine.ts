import type { IAutoMovieHumanArmWalk, IAutoMovieHumanSourceDefinition } from "@automovie/interface";
import { humanArmWalkPrepare } from "./humanArmWalkPrepare";
import { humanSiteDefinitionPublish } from "../../calibration/site-definition/humanSiteDefinitionPublish";


/**
 * Publish this actual arm from its shared generating controls; callers
 * needing the palm request prepare directly.
 */
export function humanArmWalkDefine(
  ...args: IAutoMovieHumanArmWalk.DefineArgs
): IAutoMovieHumanSourceDefinition {
  return humanSiteDefinitionPublish(humanArmWalkPrepare(...args));
}

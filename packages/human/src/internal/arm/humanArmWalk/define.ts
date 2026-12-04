import type { IAutoMovieHumanArmWalk, IAutoMovieHumanSourceDefinition } from "@automovie/interface";
import { AutoMovieHumanSiteDefinition } from "../../../generation/AutoMovieHumanSiteDefinition";

import { prepare } from "./prepare";

export function define(
  ...args: IAutoMovieHumanArmWalk.DefineArgs
): IAutoMovieHumanSourceDefinition {
  return AutoMovieHumanSiteDefinition.publish(prepare(...args));
}

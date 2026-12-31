import type { IAutoMovieCompilerQueryContext } from "@automovie/interface";

import { drawHumanArms } from "../profile-loft/limb/drawHumanArms";

/** Observe each drawing without retaining arm sections from another body. */
export function installHumanArms(current: IAutoMovieCompilerQueryContext): drawHumanArms.Read {
  return (input) => current.service("human.armSketches", drawHumanArms, input);
}

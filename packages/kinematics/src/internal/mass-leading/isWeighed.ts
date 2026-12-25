import type { IAutoMovieResolvedRig } from "@automovie/interface";

import { massOfRig } from "./massOfRig";

/** Whether a body weighs something. */
export function isWeighed(
  rig: Pick<IAutoMovieResolvedRig, "rig" | "mass">,
): boolean {
  return massOfRig(rig) > 0;
}

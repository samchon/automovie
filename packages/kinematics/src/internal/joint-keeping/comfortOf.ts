import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigComfort,
} from "@automovie/interface";

import { freedomOf } from "./freedomOf";

/** How unwelcome the values of a coordinate are to its body, or `null` when not stated. */
export function comfortOf(
  rig: IAutoMovieResolvedRig,
  coordinate: number,
): IAutoMovieRigComfort | null {
  return freedomOf(rig, coordinate)?.comfort ?? null;
}

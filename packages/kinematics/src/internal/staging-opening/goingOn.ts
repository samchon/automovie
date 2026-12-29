import type {
  IAutoMovieResolvedRig,
  IAutoMovieStagedState,
} from "@automovie/interface";

import type { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import { sameRigStructure } from "./sameRigStructure";

/**
 * Name the bodies that can go on from an earlier motion, as the reading of a staging takes them.
 *
 * Such a body was there with the same id and the same rig. The field is absent when there is none, so
 * a staging that goes on from nothing keeps its record.
 *
 * @param rigs The admitted rig of each body by its id.
 */
export function goingOn(
  rigs: Readonly<Record<string, IAutoMovieResolvedRig | null>>,
  state: IAutoMovieStagedState | null,
): Pick<AutoMovieKinematicsStagingReading.IProps, "goesOn"> {
  if (!state) return {};
  let goesOn: string[] | undefined;
  for (const { id, rig, sample, partial } of state.bodies) {
    if (partial || sample.type !== "present") continue;
    const after = rigs[id];
    if (after && sameRigStructure(rig, after)) (goesOn ??= []).push(id);
  }
  return goesOn === undefined ? {} : { goesOn };
}

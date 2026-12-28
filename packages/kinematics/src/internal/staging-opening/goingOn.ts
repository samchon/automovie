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
  const goesOn: readonly string[] = (state?.bodies ?? []).flatMap(
    ({ id, rig, sample, partial }) => {
      if (partial || sample.type !== "present") return [];
      const after = rigs[id];
      return after && sameRigStructure(rig, after) ? [id] : [];
    },
  );
  return goesOn.length === 0 ? {} : { goesOn };
}

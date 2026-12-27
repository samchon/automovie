import type { IAutoMovieStagingAimFrame } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IFaults } from "./IFaults";
import { measureTurns } from "./measureTurns";
import { searchFaults } from "./searchFaults";

/** Check the same accumulated turn that the final report reads at the goal. */
export function turnCountFaults(
  props: AutoMovieKinematicsBaseChecking.IProps,
  number: number,
  turns: IAutoMovieStagingAimFrame.ITurns,
  since: number,
  second: number,
): IFaults {
  return searchFaults({
    parts: [{ start: second, end: second, still: true }],
    side: "left",
    read: () => measureTurns(props, number, turns, since, second),
  });
}

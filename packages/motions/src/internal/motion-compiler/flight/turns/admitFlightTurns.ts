import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanFlight,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../../human-refusal-diagnostics/refuseHumanMotion";
import type { IFlightTurns } from "./IFlightTurns";

/**
 * Admit a flight's declared turns.
 *
 * @param turns The declared somersaults, twists and axis.
 * @param path The turns' axis in the authoring tree, for refusals.
 * @param offset The action's film offset, seconds.
 */
export function admitFlightTurns(
  turns: IAutoMovieMotionHumanFlight.ITurns,
  path: string,
  offset: number,
): IAutoMovieResult<IFlightTurns, IAutoMovieMotionError, null> {
  if (turns.somersaults === "hipFirst")
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${path}.somersaults`,
      value: turns.somersaults,
      reason: "the compiler has no flight service yet for a hip-first turn on a body landing",
      fix: "give a finite number of somersaults or land on feet",
    }, offset);
  if (!Number.isFinite(turns.somersaults))
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${path}.somersaults`,
      value: turns.somersaults,
      reason: `the somersault count ${turns.somersaults} is not finite`,
      fix: "give a finite number of somersaults",
    }, offset);
  const twists: number = turns.twists ?? 0;
  if (!Number.isFinite(twists))
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${path}.twists`,
      value: twists,
      reason: `the twist count ${twists} is not finite`,
      fix: "give a finite number of twists",
    }, offset);
  return {
    success: true,
    value: {
      somersaults: turns.somersaults,
      twists,
      axis: turns.axis ?? "transverse",
    },
  };
}

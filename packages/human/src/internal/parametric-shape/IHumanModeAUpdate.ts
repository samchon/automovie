import type { IHumanModeAOwnerUpdate } from "./IHumanModeAOwnerUpdate";

/**
 * The wall-scaling parameters of every served owner at one slider update,
 * keyed by the owner surface names the master mesh carries.
 *
 * The key set must equal the prepared evaluator's served owner set exactly:
 * a missing owner would silently keep stale geometry and an unknown key
 * serves no vertex, so both are refused at admission. Owners whose shape did
 * not change pass their reference axis and a constant unity scale, which the
 * evaluator copies verbatim.
 */
export interface IHumanModeAUpdate {
  /** Per-owner axis and scale at this update, by owner surface name. */
  owners: ReadonlyMap<string, IHumanModeAOwnerUpdate>;
}

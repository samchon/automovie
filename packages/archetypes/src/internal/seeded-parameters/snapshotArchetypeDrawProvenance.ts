import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IArchetypeDrawState } from "./IArchetypeDrawState";

/** Copy the session's provenance indexes for the caller. */
export function snapshotArchetypeDrawProvenance<Dimension extends string>(
  state: IArchetypeDrawState<Dimension>,
): AutoMovieArchetypeDrawSession.IProvenance<Dimension> {
  return {
    bands: { ...state.bands },
    models: { ...state.models },
    figures: { ...state.figures },
    units: { ...state.given },
  };
}

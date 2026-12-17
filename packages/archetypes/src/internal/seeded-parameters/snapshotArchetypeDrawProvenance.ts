import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { IArchetypeDrawState } from "./IArchetypeDrawState";

/** Detach both the indexes and the mutable intervals shared by producer recipes. */
export function snapshotArchetypeDrawProvenance<Dimension extends string>(
  state: IArchetypeDrawState<Dimension>,
): AutoMovieArchetypeDrawSession.IProvenance<Dimension> {
  const bands: IArchetypeDrawState<Dimension>["bands"] = { ...state.bands };
  for (const name in bands) {
    if (!Object.hasOwn(bands, name)) continue;
    const band: IAutoMovieArchetypeBand | undefined = bands[name];
    if (band !== undefined) {
      const { minimum, maximum, unit, source, provisional } = band;
      bands[name] = provisional === undefined
        ? { minimum, maximum, unit, source }
        : { minimum, maximum, unit, source, provisional };
    }
  }
  return {
    bands,
    models: { ...state.models },
    figures: { ...state.figures },
    units: { ...state.given },
  };
}

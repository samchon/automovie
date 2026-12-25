import type { AutoMovieArchetypeWindowCovering } from "../../models/architecture/interior/AutoMovieArchetypeWindowCovering";

/** Estimated build of a venetian blind whose author states none. */
export const BLINDS_BUILD: Readonly<AutoMovieArchetypeWindowCovering.IBlindsBuild> =
  {
    ladder: 0.35,
    ladderCord: 0.5,
    fitting: 0.5,
    inset: 1,
    tassel: [
      { at: 0, width: 0.8 },
      { at: 0.15, width: 1 },
      { at: 0.5, width: 0.85 },
      { at: 1, width: 0.4 },
    ],
  };

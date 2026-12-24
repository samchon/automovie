import type { AutoMovieArchetypeUprightPiano } from "../../models/music/AutoMovieArchetypeUprightPiano";

/**
 * How an upright piano is built that states nothing else. The 88 keys run from
 * A0 to C8. The panels, the back, the play and the colors are chosen, not taken
 * from a measured piano.
 */
export const UPRIGHT_PIANO_BUILD: Readonly<AutoMovieArchetypeUprightPiano.IBuild> =
  {
    panel: 0.02,
    back: 0.12,
    keys: 88,
    lowest: 21,
    keyBlocks: true,
    fall: 90,
    open: 90,
    pedals: 2,
    neck: 0.5,
    play: 0.003,
    caseColor: "#1d1b1a",
    pedalColor: "#ad8a46",
    whiteColor: "#f3f1ea",
    blackColor: "#121212",
  };

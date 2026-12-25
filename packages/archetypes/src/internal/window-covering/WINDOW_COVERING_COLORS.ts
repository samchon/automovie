import type { AutoMovieArchetypeWindowCovering } from "../../models/architecture/interior/AutoMovieArchetypeWindowCovering";

/** Authored colors of each window covering kind, which its author may replace. */
export const WINDOW_COVERING_COLORS: Readonly<{
  curtain: Readonly<
    Record<AutoMovieArchetypeWindowCovering.CurtainColored, string>
  >;
  curtainPanel: Readonly<
    Record<AutoMovieArchetypeWindowCovering.CurtainPanelColored, string>
  >;
  blinds: Readonly<
    Record<AutoMovieArchetypeWindowCovering.BlindsColored, string>
  >;
}> = {
  curtain: {
    rod: "#8a8f96",
    rings: "#c0c4ca",
    hems: "#a83a32",
    wand: "#e9edf2",
  },
  curtainPanel: { cloth: "#a83a32" },
  blinds: {
    slats: "#e9edf2",
    fittings: "#c0c4ca",
    handles: "#f4f6f8",
    cords: "#d6d3ca",
  },
};

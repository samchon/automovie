import type { AutoMovieArchetypeFryingPan } from "../../models/props/household/AutoMovieArchetypeFryingPan";

/** Where a pan's handles are fixed where the author states nothing: all authored. */
export const FRYING_PAN_BUILD: Readonly<AutoMovieArchetypeFryingPan.IBuild> = {
  tang: 0.18,
  tangWidth: 0.6,
  tangThickness: 0.44,
  ends: { tang: 0.3, tip: 0.5 },
  root: 0.6,
  bracket: { from: 0.35, to: 0.85 },
  bracketDepth: 1.6,
  helper: 0.8,
  panColor: "#8a9096",
  handleColor: "#3a2a1e",
  fittingColor: "#5b5f63",
};

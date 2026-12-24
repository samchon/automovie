import type { AutoMovieArchetypeFryingPan } from "../../models/props/household/AutoMovieArchetypeFryingPan";

/** Where a pan's handles are fixed where the author states nothing: all authored. */
export const FRYING_PAN_BUILD: Readonly<AutoMovieArchetypeFryingPan.IBuild> = {
  tang: 0.18,
  root: 0.6,
  bracket: { from: 0.35, to: 0.85 },
  helper: 0.8,
  hold: 0.1,
  panColor: "#8a9096",
  handleColor: "#3a2a1e",
  fittingColor: "#5b5f63",
};

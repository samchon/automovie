import type { AutoMovieArchetypeBlanket } from "../../models/props/household/AutoMovieArchetypeBlanket";

/** Each kind's colour where its author states none. */
export const BLANKET_COLORS: Readonly<Record<AutoMovieArchetypeBlanket.Kind, string>> = {
  throw: "#7c5a43",
  duvet: "#f1f1ee",
  quilt: "#6e8f8a",
};

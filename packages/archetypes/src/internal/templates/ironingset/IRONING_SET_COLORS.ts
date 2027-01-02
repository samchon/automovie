import type { AutoMovieArchetypeIroningSet } from "../../../templates/props/AutoMovieArchetypeIroningSet";

export const IRONING_SET_COLORS: Readonly<{
  clothesIron: Readonly<Record<AutoMovieArchetypeIroningSet.IronColored, string>>;
  ironingBoard: Readonly<Record<AutoMovieArchetypeIroningSet.BoardColored, string>>;
}> = {
  clothesIron: { shell: "#3b7ab8", sole: "#c3c7cc", grip: "#24272c", button: "#e05a3a", dial: "#e8e8ea", mark: "#c0392b" },
  ironingBoard: { frame: "#aeb4bb", cloth: "#cdd8e6", foot: "#2d3034" },
};

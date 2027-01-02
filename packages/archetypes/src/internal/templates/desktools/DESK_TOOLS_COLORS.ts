import type { AutoMovieArchetypeDeskTools } from "../../../templates/props/AutoMovieArchetypeDeskTools";

export const DESK_TOOLS_COLORS: Readonly<{
  stapler: Readonly<Record<AutoMovieArchetypeDeskTools.StaplerColored, string>>;
  rubberStamp: Readonly<Record<AutoMovieArchetypeDeskTools.StampColored, string>>;
  inkPad: Readonly<Record<AutoMovieArchetypeDeskTools.InkPadColored, string>>;
}> = {
  stapler: { body: "#24272c", steel: "#b9bdc3", cap: "#2b5c8a" },
  rubberStamp: { die: "#a34a3c", mount: "#8a5a33", handle: "#24272c" },
  inkPad: { case: "#2f3742", pad: "#3a3f8f" },
};

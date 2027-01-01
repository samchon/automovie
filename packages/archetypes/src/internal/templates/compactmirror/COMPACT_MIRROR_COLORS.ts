import type { AutoMovieArchetypeCompactMirror } from "../../../templates/props/AutoMovieArchetypeCompactMirror";

export const COMPACT_MIRROR_COLORS: Readonly<{
  clamshellCompact: Readonly<Record<AutoMovieArchetypeCompactMirror.ClamshellColored, string>>;
  handMirror: Readonly<Record<AutoMovieArchetypeCompactMirror.HandMirrorColored, string>>;
}> = {
  clamshellCompact: { case: "#3a3a3a", pan: "#d8c8b8", glass: "#cfd8dc" },
  handMirror: { frame: "#2c2f33", glass: "#cfd8dc" },
};

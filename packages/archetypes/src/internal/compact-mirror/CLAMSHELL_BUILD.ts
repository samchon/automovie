import type { AutoMovieArchetypeCompactMirror } from "../../models/props/household/AutoMovieArchetypeCompactMirror";

/** The build of a clamshell. All of it is authored: none was measured. */
export const CLAMSHELL_BUILD: AutoMovieArchetypeCompactMirror.IClamshellBuild = {
  caseColor: "#2d2f36",
  panColor: "#d9a58c",
  glassColor: "#cfe4ee",
  chamfer: 0.1,
  opening: 150,
  tab: 0.25,
  tabDepth: 0.3,
  tabRoot: 0.04,
  pan: 0.2,
  glass: 0.05,
  knuckle: { width: 0.13, play: 0.005, behind: 1.2, leaf: 0.03 },
};

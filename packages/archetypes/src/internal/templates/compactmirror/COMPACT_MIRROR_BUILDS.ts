import type { AutoMovieArchetypeCompactMirror } from "../../../templates/props/AutoMovieArchetypeCompactMirror";

export const COMPACT_MIRROR_BUILDS: Readonly<{
  clamshellCompact: AutoMovieArchetypeCompactMirror.IClamshellBuild;
  handMirror: AutoMovieArchetypeCompactMirror.IHandMirrorBuild;
}> = {
  clamshellCompact: {
    chamfer: 0.1,
    opening: 150,
    tab: 0.25,
    tabDepth: 0.3,
    tabRoot: 0.04,
    pan: 0.2,
    glass: 0.05,
    knuckle: { width: 0.13, play: 0.005, behind: 1.2, leaf: 0.03 },
  },
  handMirror: { bevel: 0.15, back: 0.75, glass: 0.05 },
};

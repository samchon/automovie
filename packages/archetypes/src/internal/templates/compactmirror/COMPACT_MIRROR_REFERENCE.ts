import type { AutoMovieArchetypeCompactMirror } from "../../../templates/props/AutoMovieArchetypeCompactMirror";

export const COMPACT_MIRROR_REFERENCE: Readonly<{
  clamshellCompact: Readonly<Record<AutoMovieArchetypeCompactMirror.CompactDimension, number>>;
  handMirror: Readonly<Record<AutoMovieArchetypeCompactMirror.HandMirrorDimension, number>>;
}> = {
  clamshellCompact: { diameter: 0.082, thickness: 0.0228, mass: 0.09 },
  handMirror: {
    diameter: 0.15,
    thickness: 0.012,
    frameWidth: 0.012,
    handleLength: 0.11,
    handleWidth: 0.028,
    handleThickness: 0.012,
    mass: 0.25,
  },
};

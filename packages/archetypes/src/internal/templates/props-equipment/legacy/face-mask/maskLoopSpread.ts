import { difference } from "../authored-measures/difference";
import type { AutoMovieArchetypeFaceMask } from "../../../../../templates/props/AutoMovieArchetypeFaceMask";

/** The half chords where the loops meet the oval rim, after scaling its height to its width. */
export function maskLoopSpread(loops: AutoMovieArchetypeFaceMask.IBuild["loops"]) {
  const offset = (level: number) =>
    ({
      operator: "*",
      left: {
        operator: "max",
        left: difference<never>(level, 0.5),
        right: difference<never>(0.5, level),
      },
      right: { dimension: "width" },
    }) as const;
  return {
    halfWidth: { operator: "*", left: 0.5, right: { dimension: "width" } },
    upperOffset: offset(loops.upper),
    lowerOffset: offset(loops.lower),
    upperSpread: {
      type: "offset", distance: "halfWidth", perpendicular: "upperOffset", sense: "positive",
    },
    lowerSpread: {
      type: "offset", distance: "halfWidth", perpendicular: "lowerOffset", sense: "positive",
    },
  } as const;
}

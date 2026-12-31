import { LACE_UP_SHOE_TOE } from "./LACE_UP_SHOE_TOE";

/** Distances in the toe ellipse after scaling its depth to its half width. */
const offset = (station: 1 | 2 | 3) =>
  ({ operator: "*", left: LACE_UP_SHOE_TOE[station].ahead, right: { dimension: "halfBall" } }) as const;

/** Both walls of the upper follow the half chords of the same sole. */
export const TOE_CHORDS = {
  halfBall: { operator: "*", left: 0.5, right: { dimension: "width" } },
  midOffset: offset(1),
  endOffset: offset(2),
  tipOffset: offset(3),
  midChord: { type: "offset", distance: "halfBall", perpendicular: "midOffset", sense: "positive" },
  endChord: { type: "offset", distance: "halfBall", perpendicular: "endOffset", sense: "positive" },
  tipChord: { type: "offset", distance: "halfBall", perpendicular: "tipOffset", sense: "positive" },
} as const;

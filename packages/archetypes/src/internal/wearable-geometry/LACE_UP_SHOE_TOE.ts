/** Stations ahead of the ball, in shares of the depth of the toe, and the widths there. */
export const LACE_UP_SHOE_TOE = [
  { ahead: 0, half: "halfBall" },
  { ahead: 0.5, half: "midChord" },
  { ahead: 0.8, half: "endChord" },
  { ahead: 0.95, half: "tipChord" },
] as const;

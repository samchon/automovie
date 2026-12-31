/** One racket for the ready position and both hands' strokes. All distances are in metres. */
export const TENNIS_RACKET = {
  sizes: { gripDiameter: 0.034, thickness: 0.024, handleLength: 0.185, neckRadius: 0.009, rimWidth: 0.011 },
  gripRadius: 0.017,
  // The split arm's span has the mean of the rim width and head thickness as its diameter.
  throatRadius: 0.00875,
} as const;

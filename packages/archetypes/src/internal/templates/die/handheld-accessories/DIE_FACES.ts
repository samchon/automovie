/**
 * The number on each side of a die and where its pips stand, in pip spacings from the middle.
 * Opposite sides add to seven, and one, two and three run counterclockwise about the corner
 * they share.
 */
export const DIE_FACES: readonly {
  readonly side: "top" | "front" | "left" | "right" | "back" | "underside";
  readonly number: number;
  readonly pips: readonly (readonly [across: number, up: number])[];
}[] = [
  { side: "top", number: 1, pips: [[0, 0]] },
  { side: "front", number: 2, pips: [[-1, -1], [1, 1]] },
  { side: "left", number: 3, pips: [[-1, -1], [0, 0], [1, 1]] },
  { side: "right", number: 4, pips: [[-1, -1], [1, -1], [1, 1], [-1, 1]] },
  { side: "back", number: 5, pips: [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]] },
  { side: "underside", number: 6, pips: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] },
];

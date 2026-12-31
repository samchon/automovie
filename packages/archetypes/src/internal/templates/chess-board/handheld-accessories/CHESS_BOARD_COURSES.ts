/** Each file has four dark squares, starting on the first or the second rank. */
export const CHESS_BOARD_COURSES = [
  { files: ["a", "c", "e", "g"], from: 0, first: 1, ranks: [1, 3, 5, 7] },
  { files: ["b", "d", "f", "h"], from: 1, first: 2, ranks: [2, 4, 6, 8] },
] as const;

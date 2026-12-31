import type { AutoMovieArchetypeChessPiece } from "../../../../../templates/props/AutoMovieArchetypeChessPiece";

/**
 * The authored head of each kind, by which it is known: a cross on a crown, a ball
 * in a coronet, a mitre, a horse's head, a tower or a ball. The proportions are
 * chosen, since the tournament rules give no more than height and base.
 */
export const CHESS_PIECE_HEADS: Readonly<
  Record<
    AutoMovieArchetypeChessPiece.Kind,
    Readonly<AutoMovieArchetypeChessPiece.Head>
  >
> = {
  king: {
    type: "turned",
    across: { head: 0.66 },
    rise: { headHeight: 0.2, finial: 0.13 },
    profile: [
      [0.7, 0],
      [1, 0.8],
      [0.45, 1],
    ],
    finial: {
      type: "cut",
      thickness: 0.3,
      outline: [
        [-0.15, 0],
        [0.15, 0],
        [0.15, 0.45],
        [0.4, 0.45],
        [0.4, 0.75],
        [0.15, 0.75],
        [0.15, 1],
        [-0.15, 1],
        [-0.15, 0.75],
        [-0.4, 0.75],
        [-0.4, 0.45],
        [-0.15, 0.45],
      ],
    },
  },
  queen: {
    type: "turned",
    across: { head: 0.7 },
    rise: { headHeight: 0.2, finial: 0.07 },
    profile: [
      [0.6, 0],
      [0.75, 0.6],
      [1, 1],
    ],
    finial: { type: "ball" },
    points: { count: 8, radius: 0.12, out: 0.86 },
  },
  bishop: {
    type: "turned",
    across: { head: 0.52 },
    rise: { headHeight: 0.25, finial: 0.06 },
    profile: [
      [0.6, 0],
      [1, 0.35],
      [0.85, 0.65],
      [0.2, 1],
    ],
    finial: { type: "ball" },
  },
  knight: {
    type: "carved",
    across: { head: 0.88, headThickness: 0.42 },
    rise: { headHeight: 0.52 },
    outline: [
      [-0.35, 0],
      [0.3, 0],
      [0.3, 0.15],
      [0.12, 0.42],
      [0.4, 0.4],
      [0.5, 0.5],
      [0.45, 0.62],
      [0.15, 0.85],
      [0.1, 1],
      [-0.05, 0.9],
      [-0.3, 0.7],
      [-0.5, 0.4],
    ],
  },
  rook: {
    type: "tower",
    across: { head: 0.72, wall: 0.14 },
    rise: { headHeight: 0.28, merlon: 0.09 },
    merlons: { count: 6, arc: 35 },
  },
  pawn: { type: "ball", across: { head: 0.56 }, rise: {} },
};

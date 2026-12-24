import type { AutoMovieArchetypePlayingCard } from "../../models/props/equipment/AutoMovieArchetypePlayingCard";

/** Each suit's sign about its middle, in its own heights, and its colour. */
export const PLAYING_CARD_SUITS: Readonly<
  Record<
    AutoMovieArchetypePlayingCard.Suit,
    {
      readonly color: string;
      readonly outline: readonly (readonly [across: number, up: number])[];
    }
  >
> = {
  hearts: {
    color: "#c01f2e",
    outline: [
      [0, -0.5],
      [0.45, 0.05],
      [0.48, 0.28],
      [0.3, 0.48],
      [0.1, 0.42],
      [0, 0.25],
      [-0.1, 0.42],
      [-0.3, 0.48],
      [-0.48, 0.28],
      [-0.45, 0.05],
    ],
  },
  diamonds: {
    color: "#c01f2e",
    outline: [
      [0, -0.5],
      [0.38, 0],
      [0, 0.5],
      [-0.38, 0],
    ],
  },
  spades: {
    color: "#1c1c1c",
    outline: [
      [0, 0.5],
      [-0.45, -0.05],
      [-0.46, -0.25],
      [-0.28, -0.38],
      [-0.08, -0.3],
      [-0.15, -0.5],
      [0.15, -0.5],
      [0.08, -0.3],
      [0.28, -0.38],
      [0.46, -0.25],
      [0.45, -0.05],
    ],
  },
  clubs: {
    color: "#1c1c1c",
    outline: [
      [-0.12, -0.5],
      [0.12, -0.5],
      [0.06, -0.2],
      [0.22, -0.3],
      [0.42, -0.24],
      [0.48, -0.04],
      [0.36, 0.14],
      [0.16, 0.12],
      [0.24, 0.3],
      [0.14, 0.46],
      [-0.14, 0.46],
      [-0.24, 0.3],
      [-0.16, 0.12],
      [-0.36, 0.14],
      [-0.48, -0.04],
      [-0.42, -0.24],
      [-0.22, -0.3],
      [-0.06, -0.2],
    ],
  },
};

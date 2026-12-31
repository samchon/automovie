import type { DeckDrawnDimension } from "./DeckDrawnDimension";

export const DECK_GUARD: Readonly<Record<DeckDrawnDimension, number>> = {
  height: 1,
  toprail: 0.034,
  wall: 0.0026,
  rail: 0.019,
  lowest: 0.23,
  opening: 0.38,
  spacing: 1.5,
  breadth: 0.06,
  thickness: 0.015,
};

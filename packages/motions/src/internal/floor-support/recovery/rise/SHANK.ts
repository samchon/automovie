import { AutoMovieEngineAnkleDorsiflexion } from "@automovie/engine";

/**
 * Shank angles forward of vertical the feet are drawn back to, tried in
 * order, degrees: from 12 (provisional, Shepherd and Koh 1996) by 2 up to the
 * dorsiflexion of a foot that bears no weight
 * (`AutoMovieEngineAnkleDorsiflexion.unloaded`), as the seated foot being drawn does not.
 */
export const SHANK: readonly number[] = Array.from(
  {
    length:
      Math.floor((AutoMovieEngineAnkleDorsiflexion.unloaded - 12) / 2) + 1,
  },
  (_: unknown, i: number): number => 12 + 2 * i,
);


import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeBoat } from "../AutoMovieArchetypeBoat";
import { BOAT_BANDS } from "../constants/BOAT_BANDS";

/*
 * The recipe values AutoMovieArchetypeBoat publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace BoatRecipe {

  /* The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeBoat.Kind,
      Readonly<
        Partial<
          Record<AutoMovieArchetypeBoat.Dimension, IAutoMovieArchetypeBand>
        >
      >
    >
  > = BOAT_BANDS;

  /*
   * Kleshnev's rhythm, the drive's share of the stroke cycle linear in the
   * stroke rate, 0.84 r + 25.1 percent (ISBS 1996, p. 321): the share per stroke
   * a minute and the share at none.
   */
  export const RHYTHM: Readonly<{ slope: number; intercept: number }> = {
    slope: 0.0084,
    intercept: 0.251,
  };

  /*
   * The stroke rate at a speed.
   *
   * @param speed The boat's speed, metres per second.
   * @returns Strokes a minute.
   */
  export function rate(speed: number): number {
    return (60 * speed) / AutoMovieArchetypeBoat.STROKE;
  }

  /*
   * The drive's share of the stroke cycle at a stroke rate: Kleshnev's rhythm,
   * 0.84 r + 25.1 percent, the rate held inside the measured range.
   *
   * @param strokes The stroke rate, strokes a minute.
   * @returns The share, 0 to 1.
   */
  export function drive(strokes: number): number {
    const r: number = Math.min(Math.max(strokes, AutoMovieArchetypeBoat.RATES[0]), AutoMovieArchetypeBoat.RATES[1]);
    return RHYTHM.slope * r + RHYTHM.intercept;
  }
}

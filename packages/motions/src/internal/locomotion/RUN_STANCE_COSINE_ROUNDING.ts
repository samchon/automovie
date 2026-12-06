/**
 * How near the knee's cosine may come to the mid-stance bend's before the
 * comparison falls back to the angle itself.
 *
 * The angle test rounds an inverse cosine (one unit in the last place of a
 * value near π/4), a scale to degrees and the comparison. Mapped back through
 * the cosine's slope, sin(45°) < 1, that is under two units in the last place
 * of a cosine near 0.707, each of them `Number.EPSILON / 2`. Four times
 * `Number.EPSILON` leaves both tests the same verdict outside this band.
 */
export const RUN_STANCE_COSINE_ROUNDING: number = 4 * Number.EPSILON;

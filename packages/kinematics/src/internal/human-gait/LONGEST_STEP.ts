/**
 * The longest step in hip heights.
 *
 * A step spans the leading hip's flexion at its landing, 30 degrees, and the
 * trailing hip's extension at its heel's rise, 10 to 20 degrees, on straight
 * legs (Physical Medicine and Rehabilitation's stance-phase table, AAPM&R 2017;
 * Physiopedia, Muscle Activity During Gait). The upper end makes the longest one,
 * 0.78 m at a hip height of 0.93 m.
 */
export const LONGEST_STEP: number = Math.sin(30 * Math.PI / 180) +
  Math.sin(20 * Math.PI / 180);

/**
 * Steps of a stored addition to a normal in one unit of it.
 *
 * It is the difference of two unit vectors, so no component passes 2, and that is
 * the end of a signed 16-bit number. A flat blend can ask for more and gets that.
 */
export const SKIN_TURN_STEPS: number = 16_383;

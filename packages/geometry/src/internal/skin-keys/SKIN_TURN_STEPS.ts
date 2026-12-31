/**
 * Steps of a stored addition to a normal in one unit of it.
 *
 * It is the difference of two unit vectors, which is never longer than 2, and that is
 * the end of a signed 16-bit number. A blend that flattens the skin can ask for more at
 * rest. It gets the best addition of that length, and `dulled` states what is missing.
 */
export const SKIN_TURN_STEPS: number = 16_383;

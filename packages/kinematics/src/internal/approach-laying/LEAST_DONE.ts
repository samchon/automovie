/**
 * Part of a step that is done at least when its target is met with speed and nobody knows its room.
 *
 * A choice, no measurement. With less the movement runs on far behind the target: 3.1
 * times its way when 0.32 are done, 6.1 times at a share of 0.3. A higher speed is given
 * by the second term, and up to 2.9 times the mean speed a coordinate then goes back by
 * at most 1.3 hundredths of its way. It is a share, so it holds for every size.
 */
export const LEAST_DONE = 0.32;

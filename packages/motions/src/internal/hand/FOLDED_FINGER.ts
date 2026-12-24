/**
 * Clinical flexion of a finger folded into the palm, from the knuckle to the tip, degrees.
 *
 * An authored choice inside the range of each joint, so a thick finger presses into the palm and
 * a thin one stays short of it.
 *
 * @todo Waits for digits that close until they touch what the declaration names. Then a fist and
 *   every folded finger name the palm, and these degrees go.
 */
export const FOLDED_FINGER: readonly [number, number, number] = [85, 95, 60];

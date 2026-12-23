/**
 * The affordance ids:
 *
 * - `grip`: a cigarette's pinch just beyond its filter, or the hand round a
 *   lighter's body.
 * - `mouth`: a cigarette's filter end, which the lips take.
 * - `flame`: where fire is: a cigarette's lit end, or the point above a
 *   lighter's top where its flame stands.
 * - `wheel`: a lighter's spark wheel, a knob the thumb rolls a quarter turn.
 * - `valve`: a lighter's gas lever, a button the thumb presses its travel deep.
 * - `valvePad`: the top of that button, where the thumb lies.
 */
export type SmokingPropDrawAffordance =
  | "grip"
  | "mouth"
  | "flame"
  | "wheel"
  | "valve"
  | "valvePad";

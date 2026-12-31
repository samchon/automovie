/**
 * The free dimensions, metres unless stated:
 *
 * - `length`: a cigarette's length, or a lighter's height.
 * - `diameter`: a cigarette's diameter, or a lighter's thickness along `+Z`.
 * - `width`: a lighter's width along `+X`.
 * - `filter`: the length of a cigarette's filter.
 * - `pinch`: where the fingers hold a cigarette, as the share of its paper from
 *   the filter to the lit end.
 * - `wheelDiameter`, `wheelWidth`: a lighter's spark wheel.
 * - `buttonDepth`, `buttonHeight`, `buttonTravel`: its gas button along `Z`, how
 *   far it stands out of the case, and how far the thumb presses it.
 * - `flameHeight`: from the lighter's top to the flame's place.
 * - `mass`: kilograms.
 */
export type SmokingPropDrawDimension =
  | "length"
  | "diameter"
  | "width"
  | "filter"
  | "pinch"
  | "wheelDiameter"
  | "wheelWidth"
  | "buttonDepth"
  | "buttonHeight"
  | "buttonTravel"
  | "flameHeight"
  | "mass";

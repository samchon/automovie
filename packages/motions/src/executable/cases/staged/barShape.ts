import type { FINGERS } from "../../../internal/whole-body/FINGERS";

/**
 * The shape in `FINGERS` of a hand that holds a bar at the roots of its fingers.
 *
 * Each shape is meant for bars of its own span, the first one from 5 mm and the last one up to 20 mm. A hand closes with
 * `graspOf` on what is thinner or thicker.
 *
 * @param radius Metres from the middle line of the bar to its surface.
 */
export function barShape(radius: number): keyof typeof FINGERS {
  return radius <= 0.01 ? "gripped" : radius <= 0.015 ? "grippedThick" : "grippedWide";
}

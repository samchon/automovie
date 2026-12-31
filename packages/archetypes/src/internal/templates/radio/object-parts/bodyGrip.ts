import { BAR_LAYS } from "./BAR_LAYS";
import type { IObjectPart } from "./IObjectPart";

/**
 * A hand's grip round a rod, a bar or a body, on its axis.
 *
 * @param at The middle of the held stretch, on the axis.
 * @param lay The axis of the body and the side to which the palm looks from it.
 * @param length The held length along the axis, metres.
 * @param radius The radius of the body there, metres.
 * @param more Its matter and what carries it.
 */
export function bodyGrip(
  at: IObjectPart.Point,
  lay: keyof typeof BAR_LAYS,
  length: IObjectPart.Measure,
  radius: IObjectPart.Measure,
  more: Pick<IObjectPart.ISite, "matter" | "on">,
): IObjectPart.ISite {
  return {
    ...more,
    at,
    turn: BAR_LAYS[lay].site,
    surface: { type: "span", length, radius },
  };
}

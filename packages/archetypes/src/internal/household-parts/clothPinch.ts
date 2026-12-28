import { scaled } from "../authored-measures/scaled";
import type { IObjectPart } from "../object-parts/IObjectPart";

/** The stretch of cloth between a thumb and two fingers, metres. Estimated. */
const PADS: number = 0.02;

/**
 * A pinch of cloth between a thumb and the fingers, whose closed fingers go round `held`.
 *
 * @param at The middle of the pinched cloth.
 * @param held Thickness of what lies between the fingers, metres.
 * @param turn The way of the hand, which comes from `+Y`; from above when absent.
 */
export function clothPinch(
  at: IObjectPart.Point,
  held: IObjectPart.Measure,
  turn?: IObjectPart.Turn,
): Omit<IObjectPart.ISite, "on"> {
  return {
    at,
    ...(turn !== undefined ? { turn } : {}),
    surface: { type: "span", length: PADS, radius: scaled<string>(0.5, held) },
    matter: "fabric",
  };
}

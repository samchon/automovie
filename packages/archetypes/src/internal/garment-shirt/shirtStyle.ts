import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";
import type { IShirtStyle } from "./IShirtStyle";
import { cuffSites } from "./cuffSites";
import { shirtCollar } from "./shirtCollar";
import { shirtPatch } from "./shirtPatch";

/**
 * The style of a shirt itself: buttoned cuffs, and the collar and the chest
 * pocket its caller asks for.
 */
export function shirtStyle(params: Shirt.IParams): IShirtStyle {
  const { collar, breastPocket } = params;
  return {
    name: "shirt",
    lapped: "stand",
    ...(collar === undefined ? {} : { neck: shirtCollar(params, collar, params.placket) }),
    ...(breastPocket ? { parts: [shirtPatch(params)] } : {}),
    sites: cuffSites(params, true),
  };
}

import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";
import type { IShirtStyle } from "./IShirtStyle";
import { cuffSites } from "./cuffSites";
import { shirtCollar } from "./shirtCollar";
import { shirtPatch } from "./shirtPatch";

/**
 * The style of a shirt itself: buttoned cuffs, and the collar and the chest
 * pocket its caller asks for.
 *
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/simon/src/shared.mjs`
 *   `decorateBarrelCuff`: each cuff is cut twice. Its interlining is the usual one.
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/simon/src/buttonplacket.mjs`
 *   36-55: the facing is cut three times as wide as it is worn.
 */
export function shirtStyle(params: Shirt.IParams): IShirtStyle {
  const { collar, breastPocket } = params;
  return {
    name: "shirt",
    // `freesewing.eu/docs/designs/simon/instructions`, steps 1, 9 and 20: cuffs of two cloths
    // and an interlining, a button placket folded twice and a hem turned twice.
    plies: { cuff: 3, placket: 3, hem: 3, ...params.plies },
    lapped: "stand",
    ...(collar === undefined ? {} : { neck: shirtCollar(params, collar, params.placket) }),
    ...(breastPocket ? { parts: [shirtPatch(params)] } : {}),
    sites: cuffSites(params, true),
  };
}

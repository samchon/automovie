import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";
import { GARMENT_FASTENERS } from "../garment-pattern/GARMENT_FASTENERS";
import { solidAt } from "../garment-pattern/solidAt";
import type { IShirtStyle } from "./IShirtStyle";
import { cuffSites } from "./cuffSites";
import { placketButtons } from "./placketButtons";
import { shirtCollar } from "./shirtCollar";
import { shirtPatch } from "./shirtPatch";

/**
 * The style of a shirt itself: buttoned cuffs, and the collar and the chest
 * pocket its caller asks for.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): each cuff is cut
 *   twice, and the facing three times as wide as it is worn. The cuff's interlining is the
 *   usual one
 */
export function shirtStyle(params: Shirt.IParams): IShirtStyle {
  const { collar, breastPocket, button = GARMENT_FASTENERS.shirtButton } = params;
  const buttons = placketButtons(params.stations, button);
  return {
    name: "shirt",
    // As FreeSewing sews its shirt: cuffs of two cloths and an interlining, a button
    // placket folded twice and a hem turned twice.
    plies: { cuff: 3, placket: 3, hem: 3, ...params.plies },
    lapped: "stand",
    ...(collar === undefined ? {} : { neck: shirtCollar(params, collar, params.placket) }),
    ...(breastPocket ? { parts: [shirtPatch(params)] } : {}),
    sites: [...cuffSites(params, true), ...buttons.sites],
    solids: [
      ...["leftCuffButton", "rightCuffButton"].map((site) => solidAt(site, button)),
      ...buttons.solids,
    ],
  };
}

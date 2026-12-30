import type { IAutoMovieGarmentSite } from "@automovie/interface";

import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";
import { GARMENT_FASTENERS } from "../garment-pattern/GARMENT_FASTENERS";
import { cuffSites } from "./cuffSites";
import { placketButtons } from "./placketButtons";
import { shirtCollar } from "./shirtCollar";
import { shirtHemPlies } from "./shirtHemPlies";
import { shirtPatch } from "./shirtPatch";
import { shirtPocket } from "./shirtPocket";

/**
 * The style of a shirt, closed T-shirt, or sleeveless vest: cuffs (buttoned on an open
 * shirt) or open armholes, front buttons on an open front, and the collar and chest pocket
 * its caller asks for.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): each cuff is cut
 *   twice, and the facing three times as wide as it is worn. The cuff's interlining is the
 *   usual one
 */
export function shirtStyle(
  params: Shirt.IDraft,
  attachedWaist: boolean = false,
): Shirt.IStyle {
  const { collar, breastPocket, button = GARMENT_FASTENERS.shirtButton } = params;
  const closed: boolean = params.closed === true;
  const sleeveless: boolean = params.sleeveless === true;
  const stations: readonly number[] = closed ? [] : (params.stations ?? []);
  const buttons = placketButtons(stations, button);
  const sleeves = params.sleeveless
    ? {
        sites: (["left", "right"] as const).map(
          (side): IAutoMovieGarmentSite => ({
            type: "socket",
            id: `${side}Armhole`,
            depth: params.depth,
            at: { type: "opening", opening: `${side}.armhole` },
          }),
        ),
        solids: [],
      }
    : cuffSites(params, closed ? undefined : button);
  return {
    name: "shirt",
    // As FreeSewing sews its shirt: cuffs of two cloths and an interlining, a button
    // placket folded twice and a hem turned twice. A closed T-shirt or sleeveless vest
    // turns hems and armholes once and sews a single-ply closed front.
    plies: {
      cuff: closed || sleeveless ? 2 : 3,
      placket: closed ? 1 : 3,
      ...params.plies,
      hem: shirtHemPlies(params),
    },
    ...(attachedWaist ? { attachedWaist: true } : {}),
    ...(closed ? { closed: true } : attachedWaist ? {} : { lapped: "stand" as const }),
    ...(collar === undefined ? {} : { neck: shirtCollar(params, collar, closed || attachedWaist ? undefined : params.placket) }),
    ...(breastPocket ? {
      frontPoints: { left: shirtPocket(params) },
      parts: [shirtPatch(params, attachedWaist)],
    } : {}),
    sites: [...sleeves.sites, ...buttons.sites],
    solids: [...sleeves.solids, ...buttons.solids],
  };
}

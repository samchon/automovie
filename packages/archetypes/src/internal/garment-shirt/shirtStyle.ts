import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";
import type { IShirtStyle } from "./IShirtStyle";
import { cuffSites } from "./cuffSites";
import { shirtCollar } from "./shirtCollar";

/**
 * The style of a shirt itself: buttoned cuffs, and the collar and the chest
 * pocket its caller asks for. The pocket is as deep as half the armhole.
 */
export function shirtStyle(params: Shirt.IParams): IShirtStyle {
  const { collar, breastPocket, depth } = params;
  return {
    name: "shirt",
    ...(collar === undefined ? {} : { neck: shirtCollar(params, collar) }),
    sites: [
      ...cuffSites(true),
      ...(breastPocket
        ? [
            {
              type: "socket",
              id: "pocketOpeningLeft",
              depth: depth / 2,
              at: {
                type: "line",
                piece: "left.front",
                points: ["pocketOuter", "pocketInner"],
              },
            } as const,
          ]
        : []),
    ],
  };
}

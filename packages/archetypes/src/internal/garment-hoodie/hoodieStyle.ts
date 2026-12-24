import type {
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHoodie as Hoodie } from "../../models/garment/AutoMovieArchetypeHoodie";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import type { IShirtStyle } from "../garment-shirt/IShirtStyle";
import { cuffSites } from "../garment-shirt/cuffSites";
import { wearSite } from "../garment-shirt/wearSite";
import { zipLimit } from "../garment-shirt/zipLimit";
import { zipSite } from "../garment-shirt/zipSite";
import { hoodieHood } from "./hoodieHood";
import { hoodiePocket } from "./hoodiePocket";

const SIDES = [
  ["left", "Left"],
  ["right", "Right"],
] as const;

/** The hood, the kangaroo pocket and the places of a hoodie on the shirt's cut. */
export function hoodieStyle(params: Hoodie.IParams): IShirtStyle {
  const { pocket } = params;
  const top: number = pocket.level + pocket.height;
  return {
    name: "hoodie",
    // A ribbed cuff is folded double. A pullover's facing is only the middle of its front.
    plies: { cuff: 2, placket: params.kind === "pullover" ? 1 : 2, hem: 2 },
    neck: hoodieHood(params),
    parts: [hoodiePocket(params)],
    ...(params.kind === "pullover" ? { closed: true } : {}),
    sites: [
      wearSite(params.torso),
      ...cuffSites(params, false),
      // Each mouth leans in from the bottom to the top. Both hands meet in the
      // middle of the pocket.
      ...SIDES.map(
        ([side, word]): IAutoMovieGarmentSite => ({
          type: "socket",
          id: `kangarooPocket${word}`,
          depth: pocket.top / 2,
          at: {
            type: "line",
            piece: `${side}.front`,
            points: [
              { x: pocket.width / 2, y: pocket.level },
              { x: pocket.top / 2, y: top },
            ],
          },
        }),
      ),
      ...(params.kind === "zipUp" ? zipSite("zip", params.stations) : []),
    ],
    limits: [
      ...garmentLimits("pocket", pocket, ["height"], {
        above: 0,
        reason: "a measure is positive",
      }),
      {
        path: "pocket.top",
        value: pocket.top,
        above: 2 * params.placket,
        maximum: pocket.width,
        reason: "each mouth leans in toward the top, outside the facing",
      },
      {
        path: "pocket.level",
        value: pocket.level,
        minimum: 0,
        reason: "the pocket lies between the hem and the armhole",
      },
      {
        path: "pocket.height",
        value: top,
        below: "underarm",
        reason: "the pocket lies between the hem and the armhole",
      },
      ...SIDES.flatMap(([side]) =>
        (params.levels.length ? ["hem", "waist"] : ["hem"]).map(
          (level): IAutoMovieGarmentLimit => ({
            path: "pocket.width",
            value: pocket.width / 2,
            below: `${side}.${level}.front`,
            reason: "the pocket ends before the side seam",
          }),
        ),
      ),
      ...(params.kind === "zipUp" ? [zipLimit(params.stations)] : []),
    ],
  };
}

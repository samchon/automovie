import type {
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHoodie as Hoodie } from "../../models/garment/AutoMovieArchetypeHoodie";
import { GARMENT_FASTENERS } from "../garment-pattern/GARMENT_FASTENERS";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { solidAt } from "../garment-pattern/solidAt";
import type { IShirtStyle } from "../garment-shirt/IShirtStyle";
import { cuffSites } from "../garment-shirt/cuffSites";
import { hemBandDepth } from "../garment-shirt/hemBandDepth";
import { sideLevels } from "../garment-shirt/sideLevels";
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
export function hoodieStyle(
  params: Hoodie.IParams,
  attachedWaist: boolean,
): IShirtStyle {
  const { pocket, stations, slider = GARMENT_FASTENERS.slider } = params;
  const pull = stations === undefined
    ? []
    : zipSite("zip", stations, {
        closure: "hood",
        at: {
          type: "run",
          piece: "left.placket",
          run: "front",
          from: 0,
          to: 0.01,
        },
      });
  return {
    name: "hoodie",
    // As FreeSewing sews its hoodie: ribbed cuffs and a waistband folded double. The facing
    // of a closed front is only its middle. An estimate: a front that opens is turned once,
    // which changes how stiff its edge hangs.
    plies: { cuff: 2, placket: stations === undefined ? 1 : 2, hem: 2, ...params.plies },
    neck: hoodieHood(params),
    parts: pocket ? [hoodiePocket(params, pocket)] : [],
    ...(attachedWaist ? { attachedWaist: true } : {}),
    ...(stations === undefined ? { closed: true } : {}),
    sites: [
      ...(attachedWaist ? [] : [wearSite(params.torso)]),
      ...cuffSites(params, false),
      // Each mouth leans in from the bottom to the top. Both hands meet in the
      // middle of the pocket.
      ...(pocket ? SIDES.map(
        ([side]): IAutoMovieGarmentSite => ({
          type: "socket",
          id: `${side}KangarooPocket`,
          depth: pocket.top / 2,
          at: {
            type: "line",
            piece: `${side}.front`,
            points: [
              { x: pocket.width / 2, y: pocket.level },
              { x: pocket.top / 2, y: pocket.level + pocket.height },
            ],
          },
        }),
      ) : []),
      ...pull,
    ],
    solids: pull.map(({ id }) => solidAt(id, slider)),
    limits: [
      ...(pocket ? pocketLimits(params, pocket) : []),
      ...(stations === undefined ? [] : [zipLimit(stations)]),
    ],
  };
}

function pocketLimits(
  params: Hoodie.IParams,
  pocket: Hoodie.IPocket,
): IAutoMovieGarmentLimit[] {
  return [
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
        minimum: hemBandDepth(params),
        reason: "the pocket lies between the hem and the armhole",
      },
      {
        path: "pocket.height",
        value: pocket.level + pocket.height,
        below: "underarm",
        reason: "the pocket lies between the hem and the armhole",
      },
      ...SIDES.flatMap(([side]) =>
        sideLevels(params).map(
          (level): IAutoMovieGarmentLimit => ({
            path: "pocket.width",
            value: pocket.width / 2,
            below: `${side}.${level}.front`,
            reason: "the pocket ends before the side seam",
          }),
        ),
      ),
  ];
}

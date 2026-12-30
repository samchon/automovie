import type {
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentSite,
} from "@automovie/interface";

import { AutoMovieArchetypeGarmentClosure as Closure } from "../../models/garment/AutoMovieArchetypeGarmentClosure";
import type { AutoMovieArchetypeHoodie as Hoodie } from "../../models/garment/AutoMovieArchetypeHoodie";
import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";
import { GARMENT_FASTENERS } from "../garment-pattern/GARMENT_FASTENERS";
import { garmentLimits } from "../garment-pattern/garmentLimits";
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
): Shirt.IStyle {
  const { pocket, stations, slider = GARMENT_FASTENERS.slider } = params;
  const pull = stations === undefined
    ? []
    : zipSite("zip", stations, {
        closure: "hood",
        at: {
          type: "mark",
          piece: "left.placket",
          point: "neckline",
          toward: { x: 0, y: 0 },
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
      ...cuffSites(params).sites,
      // Each mouth leans in from the bottom to the top. Both hands meet in the
      // middle of the pocket.
      ...(pocket ? SIDES.map(
        ([side]): IAutoMovieGarmentSite => ({
          type: "socket",
          id: `${side}KangarooPocket`,
          depth: { at: 0, plus: { "pocket.top": 0.5 } },
          at: {
            type: "line",
            piece: `${side}.front`,
            points: [
              { x: { at: 0, plus: { "pocket.width": 0.5 } }, y: pocket.level },
              { x: { at: 0, plus: { "pocket.top": 0.5 } }, y: { at: 0, plus: { "pocket.level": 1 } } },
            ],
          },
        }),
      ) : []),
      ...pull,
    ],
    solids: pull.flatMap((site) => Closure.hardware({ site, body: slider }).solids!),
    limits: [
      ...(pocket ? pocketLimits(params, pocket) : []),
      ...(pocket && attachedWaist ? garmentLimits("allowance", params.allowance, ["hem"], {
        minimum: 0, reason: "the pocket mouths have a cut allowance",
      }) : []),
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
        above: "pocket.facing",
        maximum: pocket.width,
        reason: "each mouth leans in toward the top, outside the facing",
      },
      {
        path: "pocket.level",
        value: pocket.level,
        minimum: hemBandDepth(params) ?? 0,
        reason: "the pocket lies between the hem and the armhole",
      },
      {
        path: "pocket.height",
        value: { at: 0, plus: { "pocket.level": 1 } },
        below: "underarm",
        reason: "the pocket lies between the hem and the armhole",
      },
      ...SIDES.flatMap(([side]) =>
        sideLevels(params).map(
          (level): IAutoMovieGarmentLimit => ({
            path: "pocket.width",
            value: { at: 0, plus: { "pocket.width": 0.5 } },
            below: `${side}.${level}.front`,
            reason: "the pocket ends before the side seam",
          }),
        ),
      ),
  ];
}

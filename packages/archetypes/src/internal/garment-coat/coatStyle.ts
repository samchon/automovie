import type {
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentSite,
} from "@automovie/interface";

import { AutoMovieArchetypeGarmentClosure as Closure } from "../../models/garment/AutoMovieArchetypeGarmentClosure";
import type { AutoMovieArchetypeCoat as Coat } from "../../models/garment/AutoMovieArchetypeCoat";
import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";
import { GARMENT_FASTENERS } from "../garment-pattern/GARMENT_FASTENERS";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { slitLimits } from "../garment-pattern/slitLimits";
import { cuffSites } from "../garment-shirt/cuffSites";
import { hemBandDepth } from "../garment-shirt/hemBandDepth";
import { placketButtons } from "../garment-shirt/placketButtons";
import { sideLevels } from "../garment-shirt/sideLevels";
import { wearSite } from "../garment-shirt/wearSite";
import { zipLimit } from "../garment-shirt/zipLimit";
import { zipSite } from "../garment-shirt/zipSite";
import { coatBelt } from "./coatBelt";
import { coatCollar } from "./coatCollar";
import { coatNeck } from "./coatNeck";
import { coatPocket } from "./coatPocket";

const SIDES = [
  ["left", "Left"],
  ["right", "Right"],
] as const;

/** The collar, the pockets and the places of a coat on the shirt's cut. */
export function coatStyle(
  params: Coat.IParams,
  attachedWaist: boolean,
): Shirt.IStyle {
  const {
    pocket, zip, stations, button = GARMENT_FASTENERS.coatButton, slider = GARMENT_FASTENERS.slider,
  } = params;
  const hemBand: number | undefined = hemBandDepth(params);
  const hemDepth: number = hemBand ?? 0;
  const hemSuffix: string = hemBand === undefined ? "" : ".hem";
  const pull = zip ? zipSite("zipPull", stations) : [];
  const front = zip
    ? { sites: pull, solids: pull.flatMap((site) => Closure.hardware({ site, body: slider }).solids!) }
    : placketButtons(stations, button);
  const neck = coatNeck(params);
  const lapped: boolean = !zip && !attachedWaist;
  const pockets = pocket && {
    left: coatPocket(pocket, params.allowance.seam, "left"),
    right: coatPocket(pocket, params.allowance.seam, "right"),
  };
  return {
    name: "coat",
    // As FreeSewing sews its jacket, a canvas lies behind the front, here with a facing
    // over it. An estimate: sleeve and hem are turned once, which changes how thick and
    // stiff these edges hang.
    plies: { cuff: 2, placket: 3, hem: 2, ...params.plies },
    neck: coatCollar({ ...params, button }, lapped ? params.placket : undefined),
    ...(attachedWaist ? { attachedWaist: true } : {}),
    ...(lapped ? { lapped: neck.type === "stand" ? "stand" : "lapel" } as const : {}),
    ...(neck.type === "stand" ? {} : { lapel: neck.type === "shawl" ? {} : { gorge: neck.params.collar.gorge } }),
    parts: [
      ...(params.belt ? [coatBelt(params.belt, params.allowance.seam, hemDepth)] : []),
      ...(pockets && pocket ? [
        {
          ...pockets.left.part,
          figures: [
            ...(pockets.left.part.figures ?? []),
            { id: "pocket.width", value: pocket.width },
            { id: "pocket.depth", value: pocket.depth },
            { id: "pocket.minimum", value: {
              type: "sum" as const, values: [hemDepth, "pocket.depth"],
            } },
          ],
        },
        pockets.right.part,
      ] : []),
    ],
    openings: pockets && { left: [pockets.left.mouth], right: [pockets.right.mouth] },
    sites: [
      ...(attachedWaist ? [] : [wearSite(params.torso)]),
      ...cuffSites(params).sites,
      ...SIDES.flatMap(([side, word]): IAutoMovieGarmentSite[] => [
        {
          type: "socket",
          id: `${side}SleeveMouth`,
          depth: (params[side] ?? params.left).length,
          at: { type: "opening", opening: `${side}.cuff` },
        },
        {
          type: "ledge",
          id: `front${word}Edge`,
          at: { type: "run", piece: `${side}.placket`, run: "front" },
        },
        ...(attachedWaist ? [] : [{
          type: "ledge" as const,
          id: `${side}Hem`,
          at: { type: "run" as const, piece: `${side}.front${hemSuffix}`, run: "hem" },
        }]),
      ]),
      // The hem starts at the centre back, beside the seam of both backs.
      ...(attachedWaist ? [] : [{
        type: "ledge" as const,
        id: "backHem",
        at: { type: "run" as const, piece: `left.back${hemSuffix}`, run: "hem", to: 1 / 4 },
      }]),
      ...front.sites,
    ],
    solids: front.solids,
    limits: [
      ...(pocket ? pocketLimits(params, pocket) : []),
      ...(zip ? [zipLimit(stations)] : []),
    ],
  };
}

function pocketLimits(
  params: Coat.IParams,
  pocket: Coat.IPocket,
): IAutoMovieGarmentLimit[] {
  return [
      ...garmentLimits("pocket", pocket, ["width", "depth"], {
        above: 0,
        reason: "a measure is positive",
      }),
      ...slitLimits("pocket", pocket),
      {
        path: "pocket.level",
        value: pocket.level,
        above: "pocket.minimum",
        below: "underarm",
        reason: "the pocket lies between the hem and the armhole",
      },
      {
        path: "pocket.centre",
        value: { at: pocket.centre, plus: { "pocket.width": -0.5 } },
        minimum: params.placket,
        reason: "the pocket lies outside the facing",
      },
      ...SIDES.flatMap(([side]) =>
        sideLevels(params).map(
          (level): IAutoMovieGarmentLimit => ({
            path: "pocket.centre",
            value: { at: pocket.centre, plus: { "pocket.width": 0.5 } },
            below: `${side}.${level}.front`,
            reason: "the pocket ends before the side seam",
          }),
        ),
      ),
  ];
}

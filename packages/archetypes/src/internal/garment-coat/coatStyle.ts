import type {
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeCoat as Coat } from "../../models/garment/AutoMovieArchetypeCoat";
import { GARMENT_FASTENERS } from "../garment-pattern/GARMENT_FASTENERS";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { slitLimits } from "../garment-pattern/slitLimits";
import { solidAt } from "../garment-pattern/solidAt";
import type { IShirtStyle } from "../garment-shirt/IShirtStyle";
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
export function coatStyle(params: Coat.IParams): IShirtStyle {
  const {
    pocket, zip, stations, button = GARMENT_FASTENERS.coatButton, slider = GARMENT_FASTENERS.slider,
  } = params;
  const hemDepth: number = hemBandDepth(params);
  const hemSuffix: string = hemDepth > 0 ? ".hem" : "";
  const pull = zip ? zipSite("zipPull", stations) : [];
  const front = zip
    ? { sites: pull, solids: pull.map(({ id }) => solidAt(id, slider)) }
    : placketButtons(stations, button);
  const neck = coatNeck(params);
  const inner: number = pocket.centre - pocket.width / 2;
  const outer: number = pocket.centre + pocket.width / 2;
  const [left, right] = [coatPocket(params, "left"), coatPocket(params, "right")];
  return {
    name: "coat",
    // As FreeSewing sews its jacket, a canvas lies behind the front, here with a facing
    // over it. An estimate: sleeve and hem are turned once, which changes how thick and
    // stiff these edges hang.
    plies: { cuff: 2, placket: 3, hem: 2, ...params.plies },
    neck: coatCollar({ ...params, button }),
    ...(zip ? {} : { lapped: neck.type === "stand" ? "stand" : "lapel" } as const),
    ...(neck.type === "stand" ? {} : { lapel: neck.type === "shawl" ? {} : { gorge: neck.params.collar.gorge } }),
    parts: [
      ...(params.belt ? [coatBelt(params.belt, params.allowance.seam, hemDepth)] : []),
      left.part,
      right.part,
    ],
    openings: { left: [left.mouth], right: [right.mouth] },
    sites: [
      wearSite(params.torso),
      ...cuffSites(params, false),
      ...SIDES.flatMap(([side, word]): IAutoMovieGarmentSite[] => [
        {
          type: "socket",
          id: `${side}SleeveOpening`,
          depth: (params[side] ?? params.left).length,
          at: { type: "opening", opening: `${side}.cuff` },
        },
        {
          type: "ledge",
          id: `frontEdge${word}`,
          at: { type: "run", piece: `${side}.placket`, run: "front" },
        },
        {
          type: "ledge",
          id: `hem${word}`,
          at: { type: "run", piece: `${side}.front${hemSuffix}`, run: "hem" },
        },
      ]),
      // The hem starts at the centre back, beside the seam of both backs.
      {
        type: "ledge",
        id: "hemCenterBack",
        at: { type: "run", piece: `left.back${hemSuffix}`, run: "hem", to: 1 / 4 },
      },
      ...front.sites,
    ],
    solids: front.solids,
    limits: [
      ...garmentLimits("pocket", pocket, ["width", "depth"], {
        above: 0,
        reason: "a measure is positive",
      }),
      ...slitLimits("pocket", pocket),
      {
        path: "pocket.level",
        value: pocket.level,
        above: hemDepth + pocket.depth,
        below: "underarm",
        reason: "the pocket lies between the hem and the armhole",
      },
      {
        path: "pocket.centre",
        value: inner,
        minimum: params.placket,
        reason: "the pocket lies outside the facing",
      },
      ...SIDES.flatMap(([side]) =>
        ["hem", ...sideLevels(params).map(({ id }) => id)].map(
          (level): IAutoMovieGarmentLimit => ({
            path: "pocket.centre",
            value: outer,
            below: `${side}.${level}.front`,
            reason: "the pocket ends before the side seam",
          }),
        ),
      ),
      ...(zip ? [zipLimit(stations)] : []),
    ],
  };
}

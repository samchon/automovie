import type {
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeCoat } from "../../../../../templates/garments/AutoMovieArchetypeCoat";
import { AutoMovieArchetypeGarmentClosure } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentClosure";
import { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { slitLimits } from "../garment-pattern/slitLimits";
import { hemBandDepth } from "../garment-shirt/hemBandDepth";
import { sideLevels } from "../garment-shirt/sideLevels";
import { zipLimit } from "../garment-shirt/zipLimit";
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
  params: AutoMovieArchetypeCoat.IParams,
  attachedWaist: boolean,
): AutoMovieArchetypeShirt.IStyle {
  const {
    pocket, zip, stations, button = AutoMovieArchetypeGarmentClosure.FASTENERS.coatButton, slider,
  } = params;
  const hemBand: number | undefined = hemBandDepth(params);
  const hemDepth: number = hemBand ?? 0;
  const hemSuffix: string = hemBand === undefined ? "" : ".hem";
  const marks = stations.map((y) => ({ point: { x: 0, y }, toward: { x: 0, y: 0 } }));
  const front = zip
    ? AutoMovieArchetypeGarmentClosure.pull({
        id: "zipPull",
        piece: "left.placket",
        closure: "placket",
        rest: {
          point: { x: 0, y: (stations[0] ?? 0) / 2 },
          toward: { x: 0, y: 0 },
        },
        marks,
        ...(slider === undefined ? {} : { body: slider }),
      })
    : AutoMovieArchetypeGarmentClosure.placket({
        prefix: "button",
        piece: "left.placket",
        marks,
        body: button,
      });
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
      ...(attachedWaist ? [] : [{
        type: "socket" as const,
        id: "wear",
        depth: params.torso,
        at: { type: "opening" as const, opening: "hem" },
      }]),
      ...AutoMovieArchetypeShirt.cuffs({
        left: params.left,
        ...(params.right === undefined ? {} : { right: params.right }),
      }).sites!,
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
      ...(front.sites ?? []),
    ],
    solids: front.solids ?? [],
    limits: [
      ...(pocket ? pocketLimits(params, pocket) : []),
      ...(zip ? [zipLimit(stations)] : []),
    ],
  };
}

function pocketLimits(
  params: AutoMovieArchetypeCoat.IParams,
  pocket: AutoMovieArchetypeCoat.IPocket,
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

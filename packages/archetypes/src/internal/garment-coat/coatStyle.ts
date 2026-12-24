import type {
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeCoat as Coat } from "../../models/garment/AutoMovieArchetypeCoat";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import type { IShirtStyle } from "../garment-shirt/IShirtStyle";
import { cuffSites } from "../garment-shirt/cuffSites";
import { wearSite } from "../garment-shirt/wearSite";
import { zipLimit } from "../garment-shirt/zipLimit";
import { zipSite } from "../garment-shirt/zipSite";
import { coatBelt } from "./coatBelt";
import { coatCollar } from "./coatCollar";

const SIDES = [
  ["left", "Left"],
  ["right", "Right"],
] as const;

/** The collar, the pockets and the places of a coat on the shirt's cut. */
export function coatStyle(params: Coat.IParams): IShirtStyle {
  const { pocket, zip, stations } = params;
  const inner: number = pocket.centre - pocket.width / 2;
  const outer: number = pocket.centre + pocket.width / 2;
  return {
    name: "coat",
    // The facing and its interlining lie behind the front's edge, and sleeve and hem are turned once.
    plies: { cuff: 2, placket: 3, hem: 2 },
    neck: coatCollar(params),
    ...(zip ? {} : { lapped: params.kind === "casualJacket" ? "stand" : "lapel" } as const),
    ...(params.kind === "casualJacket" ? {} : { lapel: params.kind === "cardigan" ? {} : { gorge: params.collar.gorge } }),
    ...(params.belt ? { parts: [coatBelt(params.belt, params.allowance.seam)] } : {}),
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
          at: { type: "run", piece: `${side}.front`, run: "hem" },
        },
        // @todo The front stays whole at the mouth, and no bag hangs behind it. The
        // compiler cuts no slit inside a piece; one opens here, with a bag sewn to
        // both of its lips.
        {
          type: "socket",
          id: `pocket${word}`,
          depth: pocket.depth,
          at: {
            type: "line",
            piece: `${side}.front`,
            points: [
              { x: outer, y: pocket.level },
              { x: inner, y: pocket.level },
            ],
          },
        },
      ]),
      // The hem starts at the centre back, beside the seam of both backs.
      {
        type: "ledge",
        id: "hemCenterBack",
        at: { type: "run", piece: "left.back", run: "hem", to: 1 / 4 },
      },
      ...(zip ? zipSite("zipPull", stations) : []),
    ],
    limits: [
      ...garmentLimits("pocket", pocket, ["width", "depth"], {
        above: 0,
        reason: "a measure is positive",
      }),
      {
        path: "pocket.level",
        value: pocket.level,
        minimum: pocket.depth,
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
        (params.levels.length ? ["hem", "waist"] : ["hem"]).map(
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

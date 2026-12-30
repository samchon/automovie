import type {
  IAutoMovieGarmentDeclaration as D,
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentSeam,
} from "@automovie/interface";

import type { AutoMovieArchetypeHeadwear as Head } from "../../models/garment/AutoMovieArchetypeHeadwear";
import { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";
import { garmentCount } from "../garment-pattern/garmentCount";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sewRuns } from "../garment-pattern/sewRuns";

export function declareHeadwear(
  location: IAutoMovieCompilerLocation | undefined,
  params: Head.IParams,
): D {
  const { girth, band, crown, gores, allowance, density, fabric, spacing, brim, ears } = params;
  const width: D.Coordinate = { at: 0, plus: { goreWidth: 1 } };
  const sectors = garmentCount("gores", gores, 4);
  const gore = "gore{i}";
  const base = "band{i}";
  const joins = (next: string): IAutoMovieGarmentSeam[] => [
    sewRuns(gore, gore, `gore${next}`, ["right"], ["left"]),
    sewRuns(base, base, `band${next}`, ["right"], ["left"]),
    sewRuns(`${base}.top`, base, gore, ["top"], ["base"]),
  ];
  const extension = (id: string, depth?: number): D.IGroupBody =>
    depth === undefined ? {} : {
      pieces: G.strip({
        id, width: "goreWidth", length: depth, allowance,
        free: { left: "mouth", right: "mouth", bottom: "mouth" },
      }).pieces,
      openings: { [base]: { bottom: null } },
      seams: [sewRuns(id, base, id, ["bottom"], ["top"])],
    };
  const right = extension("rightEar", ears);
  return G.draft(location, {
    id: "headwear",
    density,
    fabric,
    spacing,
    figures: [
      { id: "depth", value: { type: "sum", values: [crown, band] } },
    ],
    parts: [],
    groups: [{
      count: sectors.count,
      index: "i",
      each: {
        pieces: [
          {
            id: gore, grain: { x: 0, y: 1 },
            runs: [
              { id: "base", from: { x: 0, y: 0 }, allowance },
              { id: "right", from: { x: width, y: 0 }, allowance },
              { id: "left", from: { x: { at: 0, plus: { goreWidth: 0.5 } }, y: crown }, allowance },
            ],
          },
          ...G.strip({
            id: base, width: "goreWidth", length: band, allowance, fabric: params.bandFabric,
            free: { bottom: "mouth" },
          }).pieces,
        ],
      },
      atFirst: {
        figures: [{ id: "goreWidth", value: { type: "quotient", numerator: girth, denominator: gores } }],
        ...extension("brim", brim),
      },
      atSecond: extension("leftEar", ears),
      beforeLast: { seams: joins("{i.next}") },
      atLast: { ...right, seams: [...joins("{i.first}"), ...(right.seams ?? [])] },
    }],
    holds: [{ opening: "mouth" }],
    passages: params.passages,
    sites: [
      {
        type: "socket",
        id: "mouth",
        at: { type: "opening", opening: "mouth" },
        depth: { at: 0, plus: { depth: 1 } },
      },
    ],
    limits: [
      ...garmentLimits("", params, ["girth", "band", "crown"], { above: 0, reason: "a panel has positive dimensions" }),
      {
        path: "allowance",
        value: allowance,
        minimum: 0,
        reason: "the cut encloses the seam",
      },
      sectors.limit,
      ...(brim === undefined ? [] : [{ path: "brim", value: brim, above: 0, reason: "the brim projects" }]),
      ...(ears === undefined ? [] : [{ path: "ears", value: ears, above: 0, reason: "ear panels have depth" }]),
    ],
  });
}

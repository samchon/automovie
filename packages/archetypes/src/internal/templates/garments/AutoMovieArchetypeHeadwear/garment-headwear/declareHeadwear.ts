import { AutoMovieArchetypeGarmentPiece } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentSeam } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentSeam";
import { AutoMovieArchetypeGarmentDraft } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentSeam,
} from "@automovie/interface";

import type { AutoMovieArchetypeHeadwear } from "../../../../../templates/garments/AutoMovieArchetypeHeadwear";
import { garmentCount } from "../garment-pattern/garmentCount";
import { garmentLimits } from "../garment-pattern/garmentLimits";

export function declareHeadwear(
  location: IAutoMovieCompilerLocation | undefined,
  params: AutoMovieArchetypeHeadwear.IParams,
): IAutoMovieGarmentDeclaration {
  const { girth, band, crown, gores, allowance, density, fabric, spacing, brim, ears } = params;
  const width: IAutoMovieGarmentDeclaration.Coordinate = { at: 0, plus: { goreWidth: 1 } };
  const sectors = garmentCount("gores", gores, 4);
  const gore = "gore{i}";
  const base = "band{i}";
  const joins = (next: string): IAutoMovieGarmentSeam[] => [
    ...AutoMovieArchetypeGarmentSeam.sew({ id: gore, a: gore, b: `gore${next}`, runs: ["right"], others: ["left"] }).seams!,
    ...AutoMovieArchetypeGarmentSeam.sew({ id: base, a: base, b: `band${next}`, runs: ["right"], others: ["left"] }).seams!,
    ...AutoMovieArchetypeGarmentSeam.sew({ id: `${base}.top`, a: base, b: gore, runs: ["top"], others: ["base"] }).seams!,
  ];
  const extension = (id: string, depth?: number): IAutoMovieGarmentDeclaration.IGroupBody =>
    depth === undefined ? {} : {
      pieces: AutoMovieArchetypeGarmentPiece.strip({
        id, width: "goreWidth", length: depth, allowance,
        free: { left: "mouth", right: "mouth", bottom: "mouth" },
      }).pieces,
      openings: { [base]: { bottom: null } },
      seams: AutoMovieArchetypeGarmentSeam.sew({ id, a: base, b: id, runs: ["bottom"], others: ["top"] }).seams!,
    };
  const right = extension("rightEar", ears);
  return AutoMovieArchetypeGarmentDraft.draft(location, {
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
          ...AutoMovieArchetypeGarmentPiece.strip({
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

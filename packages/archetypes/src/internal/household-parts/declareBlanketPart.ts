import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBlanket } from "../../models/props/household/AutoMovieArchetypeBlanket";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { declareLoosePart } from "../object-parts/declareLoosePart";
import { clothPinch } from "./clothPinch";
import { flatPanel } from "./flatPanel";
import { limpSheet } from "./limpSheet";

type Measure = IObjectPart.Measure;

/** A blanket that lies flat and loose, its top edge toward `-Z`. */
export function declareBlanketPart(
  params: AutoMovieArchetypeBlanket.IPartParams,
  reference: typeof AutoMovieArchetypeBlanket.REFERENCE,
  stock: AutoMovieArchetypeBlanket.IBuild,
  colors: typeof AutoMovieArchetypeBlanket.COLORS,
): IAutoMoviePartAssembly {
  const { kind = "throw", fold } = params;
  const own = reference[kind];
  const width: Measure = params.width ?? own.width;
  const length: Measure = params.length ?? own.length;
  const thickness: Measure = params.thickness ?? own.thickness;
  const { edge, shoulder, flat, foldBand } = { ...stock, ...params.build };
  /** What lies flat of a side, between its two rounded rims. */
  const plain = (side: Measure): Measure =>
    difference<string>(side, scaled<string>(scaled<never>(2, flat), thickness));
  const pinch = (x: 1 | 0 | -1, z: 1 | -1): Omit<IObjectPart.ISite, "on"> =>
    clothPinch(
      [scaled<string>(scaled<never>(0.5, x), width), scaled<string>(0.5, thickness), scaled<string>(scaled<never>(0.5, z), length)],
      scaled<string>(edge, thickness),
    );
  return declareLoosePart({
    ...flatPanel([width, thickness, length], params.arealMass ?? own.arealMass, [
      { up: scaled<never>(0.5, edge), inset: 0 },
      { up: scaled<never>(0.5, shoulder.height), inset: shoulder.inset },
      { up: 0.5, inset: flat },
    ]),
    ...limpSheet(params.sheet),
    color: params.color ?? colors[kind],
    drawing: APPARATUS_DRESSES.matY,
    sites: {
      leftTopEdge: pinch(1, -1),
      topEdge: pinch(0, -1),
      rightTopEdge: pinch(-1, -1),
      bottomEdge: pinch(0, 1),
      bottomLeftCorner: pinch(1, 1),
      bottomRightCorner: pinch(-1, 1),
      centerDrape: {
        at: [0, thickness, 0],
        surface: { type: "rectangle", width: plain(width), depth: plain(length) },
        matter: "fabric",
      },
      ...(fold !== undefined
        ? {
            foldCenter: {
              at: [0, thickness, difference<string>(fold, scaled<string>(0.5, length))],
              surface: {
                type: "rectangle",
                width: plain(width),
                depth: scaled<string>(foldBand, length),
              },
              matter: "fabric",
            } as const,
          }
        : {}),
    },
  });
}

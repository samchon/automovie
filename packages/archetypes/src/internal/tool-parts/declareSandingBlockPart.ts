import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWoodworkingTool } from "../../models/props/tool/AutoMovieArchetypeWoodworkingTool";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { taperedDrawing } from "../object-parts/taperedDrawing";

type Measure = IObjectPart.Measure;

/** A block along `Z` on an abrasive sheet that is folded up at both its ends. */
export function declareSandingBlockPart(
  params: AutoMovieArchetypeWoodworkingTool.ISandingBlockPartParams,
  reference: (typeof AutoMovieArchetypeWoodworkingTool.REFERENCE)["sandingBlock"],
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params);
  const { blockLength, blockWidth, blockHeight, topInset, sheetThickness, sheetRise } = size;
  const paper = { matter: "paper", kgPerM3: MATERIAL_DENSITIES.paper } as const;
  const inside: Measure = difference<string>(blockLength, scaled<string>(2, sheetThickness));
  const inset = (value: Measure): Measure =>
    difference<string>(value, scaled<string>(2, topInset));
  const end = (side: 1 | -1): IObjectPart.IPiece =>
    boxPiece([blockWidth, sheetRise, sheetThickness], {
      ...paper,
      at: [
        0,
        sum<string>(sheetThickness, scaled<string>(0.5, sheetRise)),
        scaled<string>(scaled<string>(0.5, side), difference<string>(blockLength, sheetThickness)),
      ],
    });
  return declareObjectPart({
    kg,
    pieces: {
      sheet: boxPiece([blockWidth, sheetThickness, blockLength], {
        ...paper,
        at: [0, scaled<string>(0.5, sheetThickness), 0],
      }),
      sheetFront: end(1),
      sheetBack: end(-1),
      block: {
        ...boxPiece([blockWidth, blockHeight, inside], {
          matter: "wood",
          at: [0, sum<string>(sheetThickness, scaled<string>(0.5, blockHeight)), 0],
        }),
        drawing: taperedDrawing([
          { y: scaled<string>(-0.5, blockHeight), width: blockWidth, depth: inside },
          {
            y: difference<string>(sheetRise, scaled<string>(0.5, blockHeight)),
            width: blockWidth,
            depth: inside,
          },
          {
            y: scaled<string>(0.5, blockHeight),
            width: inset(blockWidth),
            depth: inset(inside),
          },
        ]),
      },
    },
    sites: {
      grip: {
        at: [0, sum<string>(sheetThickness, blockHeight), 0],
        turn: OBJECT_TURNS.X_TO_POS_Z,
        surface: { type: "rectangle", width: inset(inside), depth: inset(blockWidth) },
        matter: "wood",
      },
      gritFace: {
        at: [0, 0, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "rectangle", width: blockWidth, depth: blockLength },
        matter: "paper",
      },
    },
  });
}

import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePaper } from "../../models/props/equipment/AutoMovieArchetypePaper";
import { MEASURE } from "../authored-measures/MEASURE";
import { PAPER_COLORS } from "../handheld-accessories/PAPER_COLORS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";

const { less, times } = MEASURE;

/** Density of uncoated paper of 80 grams per square metre, kg/m³. */
const UNCOATED: number = 800;

/** How far inside the near edge a loose sheet is pinched unless stated, metres. */
const PINCH: number = 0.02;

/** A loose sheet lying flat, its head toward `-Z`. */
export function declarePaperSheetPart(
  params: AutoMovieArchetypePaper.ISheetPartParams,
  reference: Readonly<Record<AutoMovieArchetypePaper.Dimension, number>>,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params);
  const { width, length, thickness } = size;
  const middle: IObjectPart.Measure = times(0.5, thickness);
  const pinch: IObjectPart.Measure = less(times(0.5, length), params.pinch ?? PINCH);
  return declareObjectPart({
    kg,
    pieces: {
      sheet: boxPiece([width, thickness, length], {
        matter: "paper",
        kgPerM3: UNCOATED,
        color: params.colors?.paper ?? PAPER_COLORS.paper,
        roughness: 0.9,
        at: [0, middle, pinch],
        mount: [0, 0, pinch],
        ...(params.sheet === undefined
          ? {}
          : { yields: { type: "sheet", along: "z", ...params.sheet } }),
      }),
    },
    sites: {
      grip: bodyGrip(
        [0, middle, pinch],
        "x+z",
        width,
        middle,
        { matter: "paper" },
      ),
      face: {
        at: [0, thickness, 0],
        surface: { type: "rectangle", width, depth: length },
        matter: "paper",
      },
    },
  });
}

import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePresentationTools } from "../../models/props/instrument/AutoMovieArchetypePresentationTools";
import { difference } from "../authored-measures/difference";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";

type Measure = IObjectPart.Measure;

const { plus, times } = MEASURE;

/**
 * Density of the hollow moulded back, kg/m³. With it the reference eraser has its
 * reference mass.
 */
const MOULDED: number = 176;

/** An eraser resting on its felt, its long side along `X`, with a ridge for the hand. */
export function declareBoardEraserPart(
  params: AutoMovieArchetypePresentationTools.IPartParams,
  reference: typeof AutoMovieArchetypePresentationTools.REFERENCE.boardEraser,
  build: AutoMovieArchetypePresentationTools.IBuild,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params);
  const { length, width, bodyHeight, feltThickness } = size;
  const backing: Measure = times(build.backing, bodyHeight);
  const ridge: Measure = times(difference<never>(1, build.backing), bodyHeight);
  const [ridgeLength, ridgeWidth] = [
    times(build.ridge.length, length),
    times(build.ridge.width, width),
  ];
  const middle: Measure = plus(feltThickness, backing, times(0.5, ridge));
  const slab = {
    along: "y",
    corner: times(build.corner, width),
    round: times(0.1, feltThickness),
  } as const;
  return declareObjectPart({
    kg,
    pieces: {
      felt: boxPiece([length, feltThickness, width], {
        matter: "fabric",
        at: [0, times(0.5, feltThickness), 0],
        slab,
      }),
      backing: boxPiece([length, backing, width], {
        matter: "plastic",
        kgPerM3: MOULDED,
        at: [0, plus(feltThickness, times(0.5, backing)), 0],
        slab,
      }),
      ridge: boxPiece([ridgeLength, ridge, ridgeWidth], {
        matter: "plastic",
        kgPerM3: MOULDED,
        at: [0, middle, 0],
        bevel: times(build.edge, bodyHeight),
      }),
    },
    sites: {
      grip: bodyGrip([0, middle, 0], "x+y", ridgeLength, times(0.5, ridgeWidth), {
        matter: "plastic",
      }),
      feltFace: {
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "rectangle", width: length, depth: width },
        matter: "fabric",
      },
    },
  });
}

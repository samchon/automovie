import { CIGARETTE_REFERENCE } from "./CIGARETTE_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCigarette } from "../../../../templates/props/AutoMovieArchetypeCigarette";
import { MEASURE } from "../authored-measures/MEASURE";
import { turnedForm } from "../detail-forms/turnedForm";
import { CIGARETTE_COLORS } from "../handheld-accessories/CIGARETTE_COLORS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Density of cut tobacco and of filter fibre alike, kg/m³. With it the reference has its mass. */
const LOOSE: number = 219;

/** Where the fingers hold it unless the author says, a share of the paper: just past the filter. */
const PINCH: number = 0.17;

/** Subtle eased rim on the mouthpiece filter end and rolled paper tip at high detail. */
const FILTER_DRAWING = turnedForm([
  [0.94, 0],
  [1, 0.03],
  [1, 1],
]);

const PAPER_DRAWING = turnedForm([
  [1, 0],
  [1, 0.97],
  [0.95, 1],
]);

/** A cigarette lying on the ground along `+Z`, from its filter's end at `Z` zero to its lit end. */
export function declareCigarettePart(
  params: AutoMovieArchetypeCigarette.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: Readonly<Record<"length" | "diameter" | "filter" | "mass", number>> = CIGARETTE_REFERENCE;
  const { size, kg } = ownSizes(reference, params);
  const { length, filter } = size;
  const radius: Measure = times(0.5, size.diameter);
  const colors = { ...CIGARETTE_COLORS, ...params.colors };
  const paper: Measure = less(length, filter);
  const held: Measure = times(params.pinch ?? PINCH, paper);
  const stick = (
    from: Measure,
    long: Measure,
    color: string,
    drawing: IObjectPart.IPiece["drawing"],
  ): IObjectPart.IPiece => ({
    ...rodPiece(radius, long, {
      matter: "paper",
      kgPerM3: LOOSE,
      color,
      at: [0, radius, plus(from, times(0.5, long))],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    }),
    drawing,
  });
  const round = { type: "round", radius } as const;
  return declareObjectPart({
    kg,
    pieces: {
      filter: stick(0, filter, colors.filter, FILTER_DRAWING),
      paper: stick(filter, paper, colors.paper, PAPER_DRAWING),
    },
    sites: {
      // From the filter to as far beyond the fingers.
      grip: bodyGrip([0, radius, plus(filter, held)], "z+y", times(2, held), radius, {
        matter: "paper",
      }),
      mouth: {
        at: [0, radius, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: round,
        matter: "paper",
      },
      flame: {
        at: [0, radius, length],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: round,
        matter: "paper",
      },
    },
  });
}

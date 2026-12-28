import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeViolinBow } from "../../models/music/AutoMovieArchetypeViolinBow";
import { MEASURE } from "../authored-measures/MEASURE";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodBetween } from "../object-parts/rodBetween";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { VIOLIN_BOW_10_31 } from "../stringed-instruments/VIOLIN_BOW_10_31";
import { VIOLIN_BOW_DRESS } from "../stringed-instruments/VIOLIN_BOW_DRESS";
import { BOW_MATTERS } from "./BOW_MATTERS";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * The ribbon with the metal of the bow, which is not declared: with this density the bow of the
 * catalogue has its mass, kg/m³.
 */
const HAIR = { matter: "fabric", kgPerM3: 935 } as const;

/** A bow along `+X` from its frog at the origin's end, its hair at height zero. */
export function declareViolinBowPart(
  params: AutoMovieArchetypeViolinBow.IPartParams,
  reference: typeof AutoMovieArchetypeViolinBow.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes({ ...reference, ...VIOLIN_BOW_10_31 }, params);
  const { length, hair, head, radius, grip, frogWidth, tipWidth, ribbonThickness } = size;
  const frog: Measure = less(length, hair);
  const axis: Measure = less(head, radius);
  const under = (x: Measure): IObjectPart.ISite => ({
    at: [x, 0, 0],
    turn: BAR_LAYS["x-y"].site,
    surface: { type: "point" },
    matter: "fabric",
    holds: { turnY: { type: "open" } },
  });
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        stick: rodBetween(radius, [0, axis, 0], [length, axis, 0], BOW_MATTERS.stick),
        frog: boxPiece([frogWidth, head, size.frogDepth], {
          ...BOW_MATTERS.frog,
          at: [less(frog, times(0.5, frogWidth)), times(0.5, head), 0],
        }),
        head: boxPiece([tipWidth, head, tipWidth], {
          ...BOW_MATTERS.stick,
          at: [less(length, times(0.5, tipWidth)), times(0.5, head), 0],
        }),
        ribbon: boxPiece([hair, ribbonThickness, size.ribbonWidth], {
          ...HAIR,
          at: [plus(frog, times(0.5, hair)), times(0.5, ribbonThickness), 0],
        }),
      },
      VIOLIN_BOW_DRESS,
    ),
    sites: {
      grip: bodyGrip([plus(frog, times(0.5, grip)), axis, 0], "x+y", grip, radius, {
        matter: "wood",
      }),
      hairFrog: under(frog),
      hairTip: under(length),
    },
  });
}

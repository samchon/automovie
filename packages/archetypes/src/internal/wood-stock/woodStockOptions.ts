import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeWoodStock } from "../../models/props/tool/AutoMovieArchetypeWoodStock";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { statedLimits } from "../authored-measures/statedLimits";
import { WOOD_STOCK_UNITS } from "./WOOD_STOCK_UNITS";

/**
 * The limits of each kind's measurements. A kind reports a measurement that
 * only the other kind has.
 *
 * @param fixed The sizes the author gave; a lesser one left out keeps its law.
 */
export function woodStockOptions(
  fixed: Readonly<Partial<Record<Dimension, number | undefined>>>,
): Readonly<
  Record<AutoMovieArchetypeWoodStock.Kind, IAutoMovieModelOption<Dimension>>
> {
  return {
    board: {
      limits: {
        ...authoredLimits<Dimension>(WOOD_STOCK_UNITS, {
          length: "The tape runs along the board.",
          width: "The saw crosses the board.",
          thickness: "The board is a plank.",
          mass: "The board weighs something.",
        }),
        ...statedLimits<Dimension>(fixed, WOOD_STOCK_UNITS, {
          cut: "The line lies in from the measured end.",
          hold: "The hand holds the board in from the measured end.",
        }),
      },
    },
    sawhorse: {
      limits: {
        ...authoredLimits<Dimension>(WOOD_STOCK_UNITS, {
          height: "The work lies above the floor.",
          length: "The beam runs under the work.",
          width: "The beam has a flat top.",
          beamDepth: "The beam stands on its edge.",
          spread: "The feet stand apart.",
          legDiameter: "The legs carry the beam.",
          mass: "The sawhorse weighs something.",
        }),
        ...statedLimits<Dimension>(fixed, WOOD_STOCK_UNITS, {
          legSpan: "The two pairs of legs stand apart.",
          rungRise: "The rung lies above the feet.",
          rungDiameter: "The rung ties two legs.",
        }),
      },
    },
  };
}

type Dimension = AutoMovieArchetypeWoodStock.Dimension;

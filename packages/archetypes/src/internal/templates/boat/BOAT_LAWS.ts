import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import type { BoatDimension } from "./BoatDimension";
import type { IBoatForm } from "./IBoatForm";

const HALF = AutoMovieArchetypeMeasure.product<BoatDimension>([0.5, AutoMovieArchetypeMeasure.quantity("beam")]);

export const BOAT_LAWS: Readonly<
  Record<IBoatForm["rowing"], Readonly<Partial<Record<BoatDimension, IAutoMovieModelDeclaration.IArithmetic<BoatDimension>>>>>
> = {
  sculls: {
    parallel: AutoMovieArchetypeMeasure.product<BoatDimension>([0.25, AutoMovieArchetypeMeasure.quantity("length")]),
    lockAft: AutoMovieArchetypeMeasure.product<BoatDimension>([0.22, AutoMovieArchetypeMeasure.quantity("beam")]),
    lockOverSeat: AutoMovieArchetypeMeasure.product<BoatDimension>([0.17, AutoMovieArchetypeMeasure.quantity("beam")]),
    oarInboard: AutoMovieArchetypeMeasure.sum<BoatDimension>([HALF, 2 * AutoMovieArchetypeUnits.INCH]),
    oarLength: AutoMovieArchetypeMeasure.product<BoatDimension>([
      AutoMovieArchetypeMeasure.ratio<BoatDimension>(25, 7),
      AutoMovieArchetypeMeasure.quantity("oarInboard"),
    ]),
  },
  paddles: {
    parallel: AutoMovieArchetypeMeasure.product<BoatDimension>([0.25, AutoMovieArchetypeMeasure.quantity("length")]),
  },
  sweeps: {
    parallel: AutoMovieArchetypeMeasure.product<BoatDimension>([0.5, AutoMovieArchetypeMeasure.quantity("length")]),
    oarInboard: AutoMovieArchetypeMeasure.difference<BoatDimension>(HALF, 0.06),
    oarLength: AutoMovieArchetypeMeasure.product<BoatDimension>([
      AutoMovieArchetypeMeasure.ratio<BoatDimension>(25, 7),
      AutoMovieArchetypeMeasure.quantity("oarInboard"),
    ]),
  },
};

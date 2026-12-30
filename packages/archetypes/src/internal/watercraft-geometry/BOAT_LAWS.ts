import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IBoatForm } from "./IBoatForm";

type Dimension = AutoMovieArchetypeBoat.Dimension;
type Laws = Partial<Record<Dimension, IAutoMovieModelDeclaration.IArithmetic<Dimension>>>;

/** Half the span between the oarlocks. */
const HALF: IAutoMovieModelDeclaration.IArithmetic<Dimension> = scaled(
  0.5,
  quantity<Dimension>("beam"),
);

/**
 * The sizes that follow the hull's own until their author states them, by the way a
 * boat is moved.
 *
 * The run of full beam is an estimated share of the length: a quarter, and a
 * half for a crew that sits along it.
 *
 * A sculled oar is Shaw and Tenney's rule: half the span plus 2 in inboard, and
 * the whole oar 25/7 of that (WoodenBoat,
 * https://www.woodenboat.com/online-exclusives/choosing-proper-length-oars). The
 * rowing thwart is WoodenBoat's oar geometry table: its near edge 0.22 of the
 * span ahead of the locks and its top 0.17 below them
 * (https://www.woodenboat.com/sites/default/files/bonus-content/oar-geometry-calculation-table.pdf).
 *
 * With sweeps two rowers share a thwart, each with one oar, so the handles end
 * short of the middle by an estimated 0.06 m each. The same ratio gives the
 * oars' length.
 */
export const BOAT_LAWS: Readonly<
  Record<IBoatForm["rowing"], Readonly<Laws>>
> = {
  sculls: {
    parallel: scaled(0.25, quantity<Dimension>("length")),
    lockAft: scaled(0.22, quantity<Dimension>("beam")),
    lockOverSeat: scaled(0.17, quantity<Dimension>("beam")),
    oarInboard: sum(HALF, 2 * AutoMovieArchetypeUnits.INCH),
    oarLength: scaled({ operator: "/", left: 25, right: 7 }, quantity<Dimension>("oarInboard")),
  },
  paddles: { parallel: scaled(0.25, quantity<Dimension>("length")) },
  sweeps: {
    parallel: scaled(0.5, quantity<Dimension>("length")),
    oarInboard: difference(HALF, 0.06),
    oarLength: scaled({ operator: "/", left: 25, right: 7 }, quantity<Dimension>("oarInboard")),
  },
};

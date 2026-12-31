import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { BoatDimension } from "./BoatDimension";

/** Symbolic oar rest-dip and lift angles (degrees) from lock height above water. */
export function oarHang<D extends string>(
  rest: D,
  height: IAutoMovieModelDeclaration.IArithmetic<D>,
): Readonly<Record<"rest" | "lift", IAutoMovieModelDeclaration.IArithmetic<D | BoatDimension>>> {
  type Name = D | BoatDimension;
  const own = (name: Name) => AutoMovieArchetypeMeasure.quantity<Name>(name);
  type Value = IAutoMovieModelDeclaration.IExpression<Name>;
  const sq = (v: Value): Value => AutoMovieArchetypeMeasure.product([v, v]);
  const turn = (out: Value, above: Value, drop: Value): IAutoMovieModelDeclaration.IArithmetic<Name> =>
    AutoMovieArchetypeMeasure.sum<Name>([
      AutoMovieArchetypeMeasure.asin<Name>(
        AutoMovieArchetypeMeasure.ratio<Name>(drop, AutoMovieArchetypeMeasure.sqrt<Name>(AutoMovieArchetypeMeasure.sum<Name>([sq(out), sq(above)]))),
      ),
      AutoMovieArchetypeMeasure.atan<Name>(AutoMovieArchetypeMeasure.ratio<Name>(above, out)),
    ]);
  const outboard = AutoMovieArchetypeMeasure.difference<Name>(own("oarLength"), own("oarInboard"));
  return {
    rest: turn(
      AutoMovieArchetypeMeasure.difference<Name>(outboard, own("bladeLength")),
      AutoMovieArchetypeMeasure.product<Name>([0.5, own("bladeWidth")]),
      height,
    ),
    lift: AutoMovieArchetypeMeasure.difference<Name>(
      own(rest),
      turn(
        outboard,
        AutoMovieArchetypeMeasure.product<Name>([-0.5, own("bladeWidth")]),
        AutoMovieArchetypeMeasure.difference<Name>(height, own("bladeClear")),
      ),
    ),
  };
}

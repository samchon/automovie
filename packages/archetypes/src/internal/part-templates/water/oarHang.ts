import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../../authored-measures/difference";
import { quantity } from "../../authored-measures/quantity";
import { quotient } from "../../authored-measures/quotient";
import { scaled } from "../../authored-measures/scaled";
import { sum } from "../../authored-measures/sum";
import type { OarDimension } from "../../watercraft-geometry/OarDimension";

/**
 * The laws of how an oar hangs in its lock, degrees: how far it turns under level at rest, where
 * the upper corner of its blade by the loom lies in the water's surface, and how far it lifts from
 * there until the lower outer corner stands clear.
 *
 * @param rest The name of the size that holds the turn at rest.
 * @param height How far the lock stands over the water, metres.
 */
export function oarHang<Dimension extends string>(
  rest: Dimension,
  height: IAutoMovieModelDeclaration.IArithmetic<Dimension>,
): Readonly<
  Record<"rest" | "lift", IAutoMovieModelDeclaration.IArithmetic<Dimension | OarDimension>>
> {
  type Name = Dimension | OarDimension;
  type Measure = IAutoMovieModelDeclaration.IArithmetic<Name>;
  const own = (name: Name) => quantity<Name>(name);
  const square = (value: Measure): Measure => ({ operator: "*", left: value, right: value });
  /** The turn at which a place `above` the line of the oar and `out` along it lies `drop` down. */
  const turn = (out: Measure, above: Measure, drop: Measure): Measure =>
    sum<Name>(
      {
        function: "asin",
        of: quotient<Name>(drop, { function: "sqrt", of: sum<Name>(square(out), square(above)) }),
      },
      { function: "atan", of: quotient<Name>(above, out) },
    );
  const outboard: Measure = difference<Name>(own("oarLength"), own("oarInboard"));
  return {
    rest: turn(
      difference<Name>(outboard, own("bladeLength")),
      scaled<Name>(0.5, own("bladeWidth")),
      height,
    ),
    lift: difference<Name>(
      own(rest),
      turn(
        outboard,
        scaled<Name>(-0.5, own("bladeWidth")),
        difference<Name>(height, own("bladeClear")),
      ),
    ),
  };
}

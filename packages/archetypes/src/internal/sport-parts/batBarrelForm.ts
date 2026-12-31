import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Measure<D extends string> = IAutoMovieModelDeclaration.IExpression<D>;

/** The barrel of a bat that turns round into its tip, whose middle is cupped out. */
export function batBarrelForm<D extends string>(size: {
  readonly length: Measure<D>;
  readonly barrelLength: Measure<D>;
  readonly tipLength: Measure<D>;
  /** Radius of the full barrel and that at the tip. */
  readonly thick: Measure<D>;
  readonly tip: Measure<D>;
}): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.IRevolve, D> {
  const { length, barrelLength, tipLength, thick, tip } = size;
  // A signed change in radius covers a flare, a straight end and a taper.
  const change = difference<D>(thick, tip);
  const start = difference<D>(length, tipLength);
  return AutoMovieArchetypeSketch.revolve<D>([
    { x: thick, y: difference<D>(length, barrelLength) },
    { x: thick, y: start },
    ...[22.5, 45, 67.5].map((angle) => ({
      x: sum<D>(tip, scaled<D>({ function: "cos", of: angle }, change)),
      y: sum<D>(start, scaled<D>({ function: "sin", of: angle }, tipLength)),
    })),
    { x: tip, y: length },
    { x: scaled<D>(0.8, tip), y: length },
    { x: scaled<D>(0.6, tip), y: difference<D>(length, scaled<D>(0.3, tip)) },
    { x: 0, y: difference<D>(length, scaled<D>(0.5, tip)) },
  ]);
}

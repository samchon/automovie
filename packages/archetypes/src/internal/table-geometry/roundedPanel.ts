import type {
  IAutoMovieConstructionLoft,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";

/** Ease the four upright corners while keeping the bearing faces flat. */
export function roundedPanel<D extends string>(
  width: Length<D>,
  height: Length<D>,
  depth: Length<D>,
  radiusShare: number,
): IAutoMovieModelDeclaration.IBind<IAutoMovieConstructionLoft, D> {
  const radius = scaled<D>(radiusShare, {
    operator: "min",
    left: height,
    right: { operator: "min", left: width, right: depth },
  });
  // Each corner passes through the diagonal of its quarter circle.
  const diagonal = scaled(1 - Math.SQRT1_2, radius);
  const x = scaled(0.5, width);
  const z = scaled(0.5, depth);
  const outline: Sketch.ISection<D>["outline"] = [1, -1].flatMap((sign) => {
    const u = (inset: Length<D>) => scaled(sign, difference(x, inset));
    const v = (inset: Length<D>) => scaled(sign, difference(z, inset));
    return [
      { point: [u(0), v(radius)], corner: true },
      { point: [u(diagonal), v(diagonal)] },
      { point: [u(radius), v(0)], corner: true },
      { point: [scaled(-1, u(radius)), v(0)], corner: true },
      { point: [scaled(-1, u(diagonal)), v(diagonal)] },
      { point: [scaled(-1, u(0)), v(radius)], corner: true },
    ] as const;
  });
  return Sketch.loft([
    Sketch.section(scaled(-0.5, height), outline),
    Sketch.section(scaled(0.5, height), outline),
  ]);
}

type Length<D extends string> = IAutoMovieModelDeclaration.IExpression<D>;

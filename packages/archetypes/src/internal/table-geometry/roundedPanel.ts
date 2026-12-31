import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { sum } from "../authored-measures/sum";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";

/** Ease the four upright corners while keeping the bearing faces flat. */
export function roundedPanel<D extends string>(
  width: Length<D>,
  height: Length<D>,
  depth: Length<D>,
  radiusShare: number,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.ILoft, D> {
  const radius = scaled<D>(radiusShare, {
    operator: "min",
    left: height,
    right: { operator: "min", left: width, right: depth },
  });
  const x = difference<D>(scaled(0.5, width), radius);
  const z = difference<D>(scaled(0.5, depth), radius);
  const outline: AutoMovieArchetypeSketch.ISection<D>["outline"] = [0, 90, 180, 270].map((from) => ({
    center: {
      x: from === 90 || from === 180 ? scaled(-1, x) : x,
      y: from >= 180 ? scaled(-1, z) : z,
    },
    radii: { x: radius, y: radius },
    from,
    to: sum<never>(from, 90),
    segments: 2,
    start: { corner: true },
    end: { corner: true },
  }));
  return AutoMovieArchetypeSketch.loft([
    AutoMovieArchetypeSketch.section(scaled(-0.5, height), outline),
    AutoMovieArchetypeSketch.section(scaled(0.5, height), outline),
  ]);
}

type Length<D extends string> = IAutoMovieModelDeclaration.IExpression<D>;

import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageBladeProp } from "../../models/props/equipment/AutoMovieArchetypeStageBladeProp";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeStageBladeProp.Dimension;
type Laws = Readonly<
  Partial<Record<Dimension, IAutoMovieModelDeclaration.IArithmetic<Dimension>>>
>;

const length = quantity<Dimension>("length");

/**
 * How the sizes of a part that only some blades have follow the others where
 * the author measures none; every share is an estimate.
 */
export const STAGE_BLADE_PART_LAWS: Readonly<
  Record<"bell" | "bow" | "binding" | "edge", Laws>
> = {
  bell: { guardDepth: scaled(0.035, length) },
  bow: {
    bowReach: scaled(
      0.5,
      difference(
        quantity<Dimension>("guardWidth"),
        quantity<Dimension>("guardThickness"),
      ),
    ),
  },
  binding: {
    bindingWidth: scaled(0.03, length),
    bindingDiameter: scaled(1.12, quantity<Dimension>("bladeWidth")),
  },
  edge: { edgeStart: scaled(0.3, length) },
};

import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelVehicle,
} from "@automovie/interface";

import type { AutoMovieArchetypeDoubleScull } from "../../models/vehicles/water/AutoMovieArchetypeDoubleScull";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

type Affordance = AutoMovieArchetypeDoubleScull.Affordance;
type Dimension = AutoMovieArchetypeDoubleScull.Dimension;

/**
 * The shell's waterline at the stem, the stern and either side amidships, and
 * its two scullers on their slides, each with two oars read from their sweep,
 * dip, feather, handle and blade-tip sites.
 */
export const DOUBLE_SCULL_VEHICLE: IAutoMovieModelDeclaration.INode<
  IAutoMovieModelVehicle.IHull<Affordance, Dimension>,
  Dimension
> = {
  type: "hull",
  samples: [
    { x: 0, y: 0, z: scaled(0.5, quantity<Dimension>("length")) },
    { x: 0, y: 0, z: scaled(-0.5, quantity<Dimension>("length")) },
    { x: scaled(0.5, quantity<Dimension>("beam")), y: 0, z: 0 },
    { x: scaled(-0.5, quantity<Dimension>("beam")), y: 0, z: 0 },
  ],
  rowers: (["bow", "stroke"] as const).map((station) => ({
    slide: `${station}Slide` as const,
    oars: (["Left", "Right"] as const).map((side) => ({
      sweep: `${station}${side}Sweep` as const,
      dip: `${station}${side}Dip` as const,
      feather: `${station}${side}Feather` as const,
      handle: `${station}${side}Handle` as const,
      tip: `${station}${side}BladeTip` as const,
      blade: quantity<Dimension>("bladeLength"),
    })),
  })),
};

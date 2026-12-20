import type { IAutoMovieModelDeclaration, IAutoMovieModelVehicle } from "@automovie/interface";

import type { AutoMovieArchetypeDoubleScull } from "../../models/vehicles/water/AutoMovieArchetypeDoubleScull";
import { DOUBLE_SCULL_BLADE_LENGTH } from "./DOUBLE_SCULL_BLADE_LENGTH";

type Affordance = AutoMovieArchetypeDoubleScull.Affordance;
type Dimension = AutoMovieArchetypeDoubleScull.Dimension;
const STEM = { operator: "*", left: 0.5, right: { dimension: "length" } } as const;
const STERN = { operator: "*", left: -0.5, right: { dimension: "length" } } as const;
const PORT = { operator: "*", left: 0.5, right: { dimension: "beam" } } as const;
const STARBOARD = { operator: "*", left: -0.5, right: { dimension: "beam" } } as const;
/**
 * The shell's waterline at the stem, the stern and either side amidships, and
 * its two scullers on their slides, each with two oars read from their sweep,
 * dip, feather, handle and blade-tip sites.
 */
export const DOUBLE_SCULL_VEHICLE: IAutoMovieModelDeclaration.INode<IAutoMovieModelVehicle.IHull<
  Affordance,
  Dimension
>, Dimension> = {
  type: "hull",
  samples: [
    { x: 0, y: 0, z: STEM },
    { x: 0, y: 0, z: STERN },
    { x: PORT, y: 0, z: 0 },
    { x: STARBOARD, y: 0, z: 0 },
  ],
  rowers: (["bow", "stroke"] as const).map((station) => ({
    slide: `${station}Slide` as const,
    oars: (["Left", "Right"] as const).map((side) => ({
      sweep: `${station}${side}Sweep` as const,
      dip: `${station}${side}Dip` as const,
      feather: `${station}${side}Feather` as const,
      handle: `${station}${side}Handle` as const,
      tip: `${station}${side}BladeTip` as const,
      blade: DOUBLE_SCULL_BLADE_LENGTH,
    })),
  })),
};

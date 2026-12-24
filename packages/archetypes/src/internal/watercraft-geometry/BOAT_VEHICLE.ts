import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelVehicle,
} from "@automovie/interface";

import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";

type Affordance = AutoMovieArchetypeBoat.Affordance;
type Dimension = AutoMovieArchetypeBoat.Dimension;

const STEM = {
  operator: "*",
  left: 0.5,
  right: { dimension: "length" },
} as const;
const STERN = {
  operator: "*",
  left: -0.5,
  right: { dimension: "length" },
} as const;
const PORT = {
  operator: "*",
  left: 0.5,
  right: { dimension: "beam" },
} as const;
const STARBOARD = {
  operator: "*",
  left: -0.5,
  right: { dimension: "beam" },
} as const;

/** The boat's waterline at the stem, the stern and either side amidships. */
export const BOAT_VEHICLE: IAutoMovieModelDeclaration.INode<
  IAutoMovieModelVehicle.IHull<Affordance, Dimension>,
  Dimension
> = {
  type: "hull",
  samples: [
    { x: 0, y: 0, z: STEM },
    { x: 0, y: 0, z: STERN },
    { x: PORT, y: 0, z: 0 },
    { x: STARBOARD, y: 0, z: 0 },
  ],
};

import type {
  AutoMovieModelMaterial,
  IAutoMovieModelDeclaration,
  IAutoMovieRigStrength,
} from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

type Measure = IAutoMovieModelDeclaration.IBind<number, AutoMovieArchetypeCart.Dimension>;

/** Where a pair of road wheels stands and what it is called. */
export interface ICartWheelPair {
  /** Between the wheels, centre to centre, metres. */
  track: Measure;

  /** The wheels' radius, metres. */
  radius: Measure;

  /** How many spokes each wheel has. */
  spokes: number;

  /** The axle's station along `+Z`, metres. */
  z: Measure;

  /** The prefix of the pair's part ids, empty for a two-wheeler's one pair. */
  prefix: string;

  /** The left and right wheels' spin knobs. */
  spins: readonly [
    AutoMovieArchetypeCart.Affordance,
    AutoMovieArchetypeCart.Affordance,
  ];

  /** The joint the pair rides, such as a turning front axle. */
  rides?: AutoMovieArchetypeCart.Affordance;

  /** What drives or holds the wheels; absent while it is unknown. */
  strength?: IAutoMovieRigStrength;

  /** What the wheels' tyres are made of, where a source says. */
  surface?: AutoMovieModelMaterial;
}

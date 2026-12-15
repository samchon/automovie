import type { AutoMovieArchetypeFriction } from "../../core/AutoMovieArchetypeFriction";
import type { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";

/** Where a pair of road wheels stands and what it is called, the input of `buildCartWheelPair`. */
export interface ICartWheelPair {
  /** Between the wheels, centre to centre, metres. */
  track: number;

  /** The wheels' radius, metres. */
  radius: number;

  /** How many spokes each wheel shows. */
  spokes: number;

  /** The axle's station along `+Z`, metres. */
  z: number;

  /** The prefix of the pair's part ids, empty for a two-wheeler's one pair. */
  prefix: string;

  /** The left and right wheels' spin knobs. */
  spins: readonly [
    AutoMovieArchetypeCart.Affordance,
    AutoMovieArchetypeCart.Affordance,
  ];

  /** The articulation the pair rides, such as a turning front axle. */
  rides?: AutoMovieArchetypeCart.Affordance;

  /** What the wheels' tyres are made of, where a source says. */
  surface?: AutoMovieArchetypeFriction.Material;
}

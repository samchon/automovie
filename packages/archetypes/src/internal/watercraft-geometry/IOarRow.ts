import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { OarColored } from "./OarColored";

/**
 * One oar of a boat and the place its lock stands.
 *
 * @template Id The family's joints and sites.
 * @template D The family's dimensions.
 */
export interface IOarRow<Id extends string, D extends string> {
  /** What its part ids end with. */
  name: string;

  /** The side of the boat it reaches over: `1` for `+X`, port. */
  sign: 1 | -1;

  /** Its joints, and the sites on its handle and at its blade's end. */
  ids: Readonly<Record<"sweep" | "dip" | "feather" | "handle" | "tip", Id>>;

  /** Its colors. */
  colors: Readonly<Record<OarColored, string>>;

  /** How far the pivot stands above what its lock stands on. */
  rise: IAutoMovieModelDeclaration.IBind<number, D>;

  /** A place about the pivot, metres up and along the boat, in the model's axes. */
  about: (
    up: IAutoMovieModelDeclaration.IBind<number, D>,
    fore: IAutoMovieModelDeclaration.IBind<number, D>,
  ) => IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, D>;
}

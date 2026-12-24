import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createPuckArchetype } from "../../../internal/ball-equipment/createPuckArchetype";
import type { AutoMovieArchetypeBall } from "../equipment/AutoMovieArchetypeBall";

/** Canonical producer and authoring contract for Puck. */
export namespace AutoMovieArchetypePuck {
  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "diameter" | "length" | "mass";

  /**
   * The affordance ids:
   *
   * - `grip`: the puck's centre, half its thickness above the ice, where one hand
   *   closes on it across its thickness (`length`) in a power grip. Its `+Y`
   *   points up and its `+X` along the model's `+X`.
   * - `edge`: the puck's edge on `+Z` at half its thickness, the face a stick's
   *   blade strikes. Its `+Y` points out along `+Z` and its `+X` along the
   *   model's `+X`; the contact is the puck's diameter across and its thickness
   *   deep.
   * - `top`: the centre of the flat upper face, an unrotated frame with `+Y` up.
   */
  export type Affordance = "grip" | "edge" | "top";

  /** The identifier, dimensions and choices of this shape. */
  export type IParams = { location?: IAutoMovieCompilerLocation } & Pick<
    AutoMovieArchetypeBall.IParams,
    "id" | "diameter" | "length" | "mass" | "sizes" | "color"
  >;

  /**
   * An ice hockey puck with a radial playing rim and upper surface.
   *
   * The puck lies flat at the origin. Its length measures thickness along +Y,
   * with the rim contact facing +Z.
   *
   * @param params The optional identifier and dimensions fixed within their
   *   recorded bands or stated of a specimen.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypePuck.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePuck.Affordance,
    AutoMovieArchetypePuck.Dimension | "circumference" | "wall" | "rebound"
  > {
    return createPuckArchetype(params, seed);
  }
}

import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
} from "@automovie/interface";
import { createLacrosseCrosseArchetype } from "../../../internal/sport-implements/createLacrosseCrosseArchetype";
import type { AutoMovieArchetypeStick } from "./AutoMovieArchetypeStick";

/** Public operations for Auto Movie Archetype Lacrosse Crosse. */
export namespace AutoMovieArchetypeLacrosseCrosse {
  /**
   * A lacrosse crosse with a mesh pocket, scoop and shaft grip.
   *
   * The head lies at the bottom, its face toward +Z. The pocket rests behind
   * the head and the scoop marks its front edge. The pocket is strung as a ball in
   * it draws it, or hangs limp from the rim when its mesh is measured.
   *
   * @param params The optional identifier and dimensions fixed within their
   *   recorded bands.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeLacrosseCrosse.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLacrosseCrosse.Affordance,
    AutoMovieArchetypeStick.Dimension
  > {
    return createLacrosseCrosseArchetype(params, seed);
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "ballDiameter"
    | "depth"
    | "head"
    | "length"
    | "mass"
    | "pocketDepth"
    | "rim"
    | "string"
    | "width";

  /**
   * The affordance ids:
   *
   * - `blade`: the head's centre in the plane of its rim, its `+Y` out of the
   *   head's face along `+Z` and its `+X` across the head. The contact is the
   *   head's width across and its length (`head`) deep.
   * - `grip`: the whole round shaft above the head, held by both hands. Its frame
   *   sits on the shaft's axis at the shaft's middle, with `+X` up the shaft
   *   and `+Y` toward `+Z`. The hands close round the shaft's diameter
   *   (`depth`), and any turn about it is the same grasp.
   * - `pocket`: where a carried ball rests in the mesh, an unrotated frame. A ball
   *   of `ballDiameter` whose origin is its bottom, set on this frame, has its
   *   centre at the head's middle and touches the strings behind it.
   * - `scoop`: the rim's lowest point at the head's front edge, which scoops a
   *   ball off the ground. Its `+Y` points along `+Z` and its `+X` across the
   *   head; the contact is the head's width across and the rim's bar deep.
   * - `lace0` to `lace11`, with a measured `mesh` only: where the mesh is laced to
   *   the rim, from its throat round.
   */
  export type Affordance =
    | "blade"
    | "grip"
    | "pocket"
    | "scoop"
    | `lace${number}`;

  /**
   * The identifier, the measured weight and shaft, the measured mesh, and any size
   * stated in place of its reference.
   */
  export type IParams = {
    location: IAutoMovieCompilerLocation;
    mass: number;
    depth: number;

    /**
     * What was measured of the pocket's mesh, which then hangs from the rim as one
     * limp bag and gives under a ball. Absent, the strings are drawn taut.
     */
    mesh?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  } & Pick<AutoMovieArchetypeStick.IMeasurements, "id" | Dimension>;
}

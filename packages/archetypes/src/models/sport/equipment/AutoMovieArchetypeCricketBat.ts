import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import { createCricketBatArchetype } from "../../../internal/sport-implements/createCricketBatArchetype";
import type { AutoMovieArchetypeStick } from "./AutoMovieArchetypeStick";

/** Canonical producer and authoring contract for CricketBat. */
export namespace AutoMovieArchetypeCricketBat {
  /**
   * A cricket bat with a rounded face, a spine that swells down the back and a
   * two-hand handle.
   *
   * The bat stands on its toe with the handle along +Y over the origin and the
   * blade's face toward +Z. The face bows back between its toe and its shoulders.
   * Without a stated size it is the longest and broadest bat the Laws allow.
   *
   * @param params The optional identifier and dimensions fixed within their
   *   recorded bands.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeCricketBat.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCricketBat.Affordance,
    AutoMovieArchetypeStick.Dimension
  > {
    return createCricketBatArchetype(params, seed);
  }
  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "bow"
    | "camber"
    | "crown"
    | "depth"
    | "edge"
    | "handleDiameter"
    | "head"
    | "length"
    | "mass"
    | "ridge"
    | "shoulder"
    | "shoulderDepth"
    | "swell"
    | "toeDepth"
    | "width";

  /**
   * The affordance ids:
   *
   * - `blade`: the face half way up the blade, where a stroke meets the ball. Its
   *   `+Y` points out of the face along `+Z` and its `+X` across the blade along
   *   the model's `+X`. The contact is the blade's width across and the blade's
   *   length (`head`) from toe to handle.
   * - `grip`: the whole round handle from the blade's shoulder to the handle's
   *   top, held by both hands. Its frame sits on the handle's axis at the run's
   *   middle, with `+X` up the handle and `+Y` toward `+Z`, the face's side.
   *   The handle is round, so any turn about it is the same grasp.
   */
  export type Affordance = "blade" | "grip";

  /**
   * The identifier, the measured weight and handle, and any size stated in place
   * of its reference. The blade is 48% of the bat's length, its spine 15% and the
   * face's flat middle half of its width, where the author states none of them.
   */
  export type IParams = {
    location: IAutoMovieCompilerLocation;
    mass: number;
    handleDiameter: number;
  } & Pick<AutoMovieArchetypeStick.IMeasurements, "id" | Dimension>;
}

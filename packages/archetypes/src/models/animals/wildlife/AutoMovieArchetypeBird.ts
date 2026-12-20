import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { BIRD_BANDS } from "../../../internal/bird-geometry/BIRD_BANDS";
import { BIRD_UNITS } from "../../../internal/bird-geometry/BIRD_UNITS";
import { createBird } from "../../../internal/bird-geometry/createBird";

/** Constructs a pigeon for the bird flight and walk laws. */
export namespace AutoMovieArchetypeBird {
  /**
   * A rock pigeon (Columba livia) standing, wings spread level. The floor is
   * at `Y = 0` midway between the feet, the bill faces `+Z` and the wings
   * spread along `X`.
   *
   * The wings and the legs are articulated; the bones' lengths are the mean
   * adult male rock pigeon's of Johnston (1990, Wilson Bulletin 102:213-225),
   * scaled by the drawn length against the band's middle; the wing's mean
   * chord is the span over the pigeon's aspect ratio 6.5 (Pennycuick 1990,
   * DOI 10.1242/jeb.150.1.171).
   *
   * @param params Source location, optional model id and fixed dimensions.
   * @param seed Draws unfixed banded dimensions.
   * @returns The standing, articulated pigeon model declaration.
   */
  export function create(
    params: AutoMovieArchetypeBird.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBird.Affordance,
    AutoMovieArchetypeBird.Dimension
  > {
    return createBird(params, seed);
  }

  /**
   * The affordance ids: wing hinges (`leftShoulder`, `rightShoulder`,
   * `leftWrist`, `rightWrist`) and leg ball joints (`leftKnee`, `rightKnee`,
   * `leftHock`, `rightHock`, `leftFoot`, `rightFoot`).
   */
  export type Affordance =
    | "leftShoulder"
    | "rightShoulder"
    | "leftWrist"
    | "rightWrist"
    | Leg;

  /** The knee, hock and base of the toes of each leg. */
  export type Leg = `${"left" | "right"}${"Knee" | "Hock" | "Foot"}`;

  /**
   * Bill tip to tail tip (`length`) and wingtip to wingtip spread level
   * (`span`), metres, and `mass`, kilograms.
   */
  export type Dimension = "length" | "span" | "mass";

  /** Source location, optional model id and fixed dimensions. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Where the production declares this model. */
    location: IAutoMovieCompilerLocation;

    /** The scene model id, which defaults to bird. */
    id?: string;
  }

  /** Units of the dimensions. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BIRD_UNITS;

  /** The rock pigeon's bands, each with its source. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieModelBand>> =
    BIRD_BANDS;
}

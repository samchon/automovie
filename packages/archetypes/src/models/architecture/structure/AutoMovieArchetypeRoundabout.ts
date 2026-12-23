import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { ROUNDABOUT_UNITS } from "../../../internal/mounted-fixtures/ROUNDABOUT_UNITS";
import { declareRoundabout } from "../../../internal/mounted-fixtures/declareRoundabout";
import { declareRoundaboutDisc } from "../../../internal/mounted-fixtures/declareRoundaboutDisc";

/** Constructs the roundabout archetype from its recipe. */
export namespace AutoMovieArchetypeRoundabout {
  /**
   * A playground roundabout's base: the spindle the disc turns on, whose axis
   * is `+y` through the origin. It stands on the place's own ground, which
   * riders push off from.
   *
   * The rotating disc with its grab bars is a separate rigid model,
   * `AutoMovieArchetypeRoundabout.disc`, whose origin is on the spindle at
   * ground level, so a rotation of its frame about `+y` turns it.
   *
   * @param params Every dimension of the base and the disc.
   * @returns The fixed assembly declaration.
   */
  export function create(
    params: AutoMovieArchetypeRoundabout.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRoundabout.Affordance,
    AutoMovieArchetypeRoundabout.Dimension
  > {
    return declareRoundabout(params);
  }

  /* The roundabout's dimensions and its rotating disc. */
  /**
   * The base's affordance id `bearing`: the top of the spindle, on which the
   * platform's underside turns.
   */
  export type Affordance = "bearing";

  /**
   * What the base is made to: the disc's `radius`, the `height` of the
   * platform's top, the thickness `deck` of the platform and the spindle's
   * radius `spindleRadius`, metres, and the base's own `mass`, kilograms.
   */
  export type Dimension =
    | "radius"
    | "height"
    | "deck"
    | "spindleRadius"
    | "mass";

  /**
   * The disc's affordance ids, in the disc's own frame, which turns about `+Y`:
   *
   * - `platform`: the disc's top at its centre, `height` above the ground, an
   *   unrotated surface frame the disc's diameter across, where riders stand or
   *   sit.
   * - `bar0` to `bar3`: the four grab bars, bar `k` at `k` quarter turns from
   *   `+Z` toward `+X`, inboard of the rim. Each grip follows its post and ends at its top.
   */
  export type DiscAffordance = "platform" | "bar0" | "bar1" | "bar2" | "bar3";

  /**
   * The disc's `radius`, the `height` of its top, its thickness `deck`, how far
   * a bar's axis stands `inboard` of the rim, `barHeight` over the platform,
   * `barDiameter` and the `gripLength` a hand may take below a bar's top,
   * metres, and the disc's `mass`, kilograms. The compiler reads `barReach`, a
   * bar's distance from the spindle, and `barSpacing`, that of two neighbours.
   */
  export type DiscDimension =
    | "radius"
    | "height"
    | "deck"
    | "inboard"
    | "barHeight"
    | "barDiameter"
    | "gripLength"
    | "mass"
    | "barReach"
    | "barSpacing";

  /** Every size of the base and the disc, metres, and their masses, kilograms. */
  export interface IParams
    extends Readonly<
      Record<
        | Dimension
        | Exclude<DiscDimension, "mass" | "barReach" | "barSpacing">,
        number
      >
    > {
    location: IAutoMovieCompilerLocation;

    /** The scene's model identifier, `roundabout` when omitted. */
    id?: string;

    /** The turning disc's mass with its bars, kilograms. */
    discMass: number;
  }

  /** Units recorded in the model's draw provenance. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = ROUNDABOUT_UNITS;

  /**
   * The disc with its four grab bars as one rigid model whose origin is on the
   * spindle at ground level: the platform's top at the roundabout's height, bar
   * `k` at the angle `k` quarter turns from `+z` toward `+x`, just inboard of
   * the rim.
   *
   * @param roundabout The roundabout whose disc this is.
   * @returns The disc model.
   */
  export function disc(
    roundabout: IParams,
  ): IAutoMovieModelDeclaration<DiscAffordance, DiscDimension> {
    return declareRoundaboutDisc(roundabout);
  }
}

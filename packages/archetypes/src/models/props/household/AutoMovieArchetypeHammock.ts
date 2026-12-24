import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { HAMMOCK_REFERENCE } from "../../../internal/hammock/HAMMOCK_REFERENCE";
import { HAMMOCK_UNITS } from "../../../internal/hammock/HAMMOCK_UNITS";
import { createHammockArchetype } from "../../../internal/hammock/createHammockArchetype";

/** Declares a hammock that swings between two posts. */
export namespace AutoMovieArchetypeHammock {
  /**
   * Declare a hammock: a quilted cloth between two spreader bars, roped to
   * the tops of two posts.
   *
   * The origin lies on the ground midway between the posts, which stand along
   * `X`. A body lies along `X`. The cloth, bars and ropes swing as one about
   * the straight line through both anchors. With a `laden` sag the channel
   * `load` lets the cloth down under a body, from 0 for none to 1.
   *
   * @param params Source location, optional scene ID and the measurements.
   * @param seed Compiler seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeHammock.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHammock.Affordance,
    AutoMovieArchetypeHammock.Dimension
  > {
    return createHammockArchetype(params, seed);
  }

  /**
   * Places and controls:
   *
   * - `hanger`: the swing about the line through both anchors, `swing` either
   *   way.
   * - `bed`: the cloth at its lowest, facing up. It rides `hanger`.
   */
  export type Affordance = "hanger" | "bed";

  /**
   * The measurements, metres except where stated:
   *
   * - `span`: from one rope anchor to the other.
   * - `anchorHeight`: the anchors above the ground.
   * - `postDiameter`: each post.
   * - `bedLength`: the cloth between its spreader bars.
   * - `bedWidth`: the cloth and its bars across.
   * - `bedThickness`: the quilted cloth.
   * - `barHeight`: the spreader bars above the ground.
   * - `sag`: the cloth's middle below its bars.
   * - `barDiameter`: a spreader bar.
   * - `ropeDiameter`: a rope.
   * - `swing`: how far the bed swings to either side, degrees below 90.
   * - `mass`: the posts, bars, ropes and cloth, kilograms.
   */
  export type Dimension =
    | "span"
    | "anchorHeight"
    | "postDiameter"
    | "bedLength"
    | "bedWidth"
    | "bedThickness"
    | "barHeight"
    | "sag"
    | "barDiameter"
    | "ropeDiameter"
    | "swing"
    | "mass";

  /** Source location, optional scene ID and the measurements. */
  export interface IParams extends Record<Exclude<Dimension, "swing">, number> {
    /** The swing to either side, degrees; 60 when left out. */
    swing?: number;

    /**
     * The cloth's middle below its bars under the body that lies in it, metres. Without
     * it the cloth keeps its `sag`.
     */
    laden?: number;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `hammock`. */
    id?: string;
  }

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HAMMOCK_UNITS;

  /** One authored layout to pass to {@link create}; it was not measured. */
  export const REFERENCE: Readonly<Record<Dimension, number>> =
    HAMMOCK_REFERENCE;
}

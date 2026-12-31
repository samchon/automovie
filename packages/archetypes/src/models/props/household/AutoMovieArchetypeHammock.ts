import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { HAMMOCK_BUILD } from "../../../internal/hammock/HAMMOCK_BUILD";
import { HAMMOCK_COLORS } from "../../../internal/hammock/HAMMOCK_COLORS";
import { HAMMOCK_REFERENCE } from "../../../internal/hammock/HAMMOCK_REFERENCE";
import { HAMMOCK_UNITS } from "../../../internal/hammock/HAMMOCK_UNITS";
import { createHammockArchetype } from "../../../internal/hammock/createHammockArchetype";
import { declareHammockPart } from "../../../internal/household-parts/declareHammockPart";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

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
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeHammock.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHammock.Affordance,
    AutoMovieArchetypeHammock.Dimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createHammockArchetype(physical, seed),
      detail,
      FITTING_DETAILS.hammock,
    );
  }

  /**
   * Places and controls:
   *
   * - `hanger`: the swing about the line through both anchors, `swing` either
   *   way.
   * - `top`: the cloth at its lowest, facing up. It rides `hanger`.
   */
  export type Affordance = "hanger" | "top";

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

  /** What of a hammock has a colour of its own. */
  export type Colored = keyof typeof HAMMOCK_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = HAMMOCK_COLORS;

  /** How a hammock is made. */
  export interface IBuild {
    /**
     * Where the ropes of each end meet their bar, from its middle in half widths of the
     * bed.
     *
     * @minItems 1
     */
    ropes: readonly number[];

    /** Density of the cloth, of the other parts'. */
    cloth: number;
  }

  /** The build of a hammock whose author states none; all of it is an estimate. */
  export const BUILD: Readonly<IBuild> = HAMMOCK_BUILD;

  /** Source location, optional scene ID and the measurements. */
  export interface IParams
    extends Record<Exclude<Dimension, "swing">, number>, AutoMovieArchetypeDetail.IOptions {
    /** The swing to either side, degrees; 60 when left out. */
    swing?: number;

    /**
     * The cloth's middle below its bars under the body that lies in it, metres. Without
     * it the cloth keeps its `sag`.
     */
    laden?: number;

    /** What the hammock is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `hammock`. */
    id?: string;
  }

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HAMMOCK_UNITS;

  /** One layout to pass to {@link create}. Its sizes are estimates. */
  export const REFERENCE: Readonly<Record<Dimension, number>> =
    HAMMOCK_REFERENCE;

  /** A size of a part in metres or degrees, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from {@link REFERENCE}, metres and degrees. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Mass of the whole hammock, kilograms. Absent, that of {@link REFERENCE} or by its materials. */
    readonly kg?: number;

    /** The cloth's middle below its bars under load, metres; adds control `load`. */
    readonly laden?: PartMeasure;

    /** What the hammock is made to, over {@link BUILD}. */
    readonly build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a hammock standing between two posts along `X`, swinging on `hanger` with site `top`.
   *
   * @param params What differs from {@link REFERENCE}.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHammockPart(params, REFERENCE);
  }
}

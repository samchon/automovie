import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLine,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareRopeStanchionsPart } from "../../../internal/architecture-parts/declareRopeStanchionsPart";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import type { ObstacleDimension } from "../../../internal/mounted-fixtures/ObstacleDimension";
import { createRopeStanchionsArchetype } from "../../../internal/mounted-fixtures/createRopeStanchionsArchetype";
import { fixtureDrawObstacle } from "../../../internal/mounted-fixtures/fixtureDrawObstacle";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares two standing posts with a rope between them. */
export namespace AutoMovieArchetypeRopeStanchions {
  /**
   * Two freestanding stanchions with grip frames on their shafts and the rope
   * between them.
   *
   * The measured dimensions set the foot clearance and positions of the three
   * bar contacts. The rope is straight, or hangs down by the author's `sag`. The
   * object stands on Y = 0 and is approached from +Z.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed Resolves unspecified values.
   * @returns The model declaration with its physical inputs.

   */
  export function create(
    params: AutoMovieArchetypeRopeStanchions.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRopeStanchions.Affordance,
    ObstacleDimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createRopeStanchionsArchetype(physical, seed),
      detail,
      FITTING_DETAILS.ropeStanchions,
    );
  }

  /**
   * The affordance ids. Both posts and the rope stand over the bases' middle,
   * and any turn about each bar is the same grasp:
   *
   * - `leftPost`, `rightPost`: the posts on `+X` and `-X`, `length` apart, each a
   *   bar a hand grips in a power grip round the post's diameter (`post`) over
   *   its whole `height`. Each frame sits on the post's axis halfway up, with
   *   `+X` up the post and `+Y` along `+Z`.
   * - `rope`: the rope between the posts, a bar a hand grips round its
   *   `ropeDiameter`, framed at its middle with `+Y` up and `+X` along the rope.
   *   A straight rope has its top at the posts' `height` and runs `length` less
   *   one post. A hanging one lies `sag` lower at its middle, and the bar is its
   *   level middle ninth.
   * - `leftEnd`, `rightEnd`: where the rope hangs on each post.
   */
  export type Affordance =
    | "leftPost"
    | "rightPost"
    | "rope"
    | "leftEnd"
    | "rightEnd";

  /**
   * The dimensions the author states, metres unless stated:
   *
   * - `length`: from one post's axis to the other's; `height`: a post's top.
   * - `post`, `base`, `ropeDiameter`: diameters; `plate`: a base's thickness.
   * - `sag`: how far the rope's middle hangs below its ends; straight when absent.
   * - `mass`: the whole set's, kilograms.
   */
  export type Dimension =
    | "base"
    | "height"
    | "length"
    | "mass"
    | "plate"
    | "post"
    | "ropeDiameter"
    | "sag";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    fixtureDrawObstacle;

  /** The numeric overrides and optional scene identifier. */
  export interface IParams
    extends Partial<Record<Dimension, number>>, AutoMovieArchetypeDetail.IOptions {
    readonly location?: IAutoMovieCompilerLocation;
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;

    /**
     * What was measured of the rope. With it the rope is a limp cord between its
     * two posts; without it, it keeps its shape.
     */
    matter?: IAutoMovieModelLine.IMatter;

    /** Colors in place of the authored ones, by part. */
    colors?: Readonly<Partial<Record<"base" | "post" | "rope", string>>>;
  }

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    length: 1.8288,
    height: 1.016,
    post: 0.06985,
    base: 0.3683,
    ropeDiameter: 0.0381,
    plate: 0.03,
    mass: 20,
  } as const;

  /** Parameters for declaring two rope stanchions as a reusable part. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /**
     * Grippable length at the middle of the rope, metres. Defaults to the clear span
     * between the posts when taut, or a single hand's grip breadth (`0.1` m) when sagging.
     */
    readonly gripLength?: IAutoMovieModelDeclaration.IBind<number, string>;

    /** Colors in place of the authored ones, by part. */
    readonly colors?: Readonly<Partial<Record<"base" | "post" | "rope", string>>>;
  }

  /**
   * Declare two freestanding rope stanchions as a reusable part exposing `leftPost`, `rightPost`,
   * `leftEnd`, `rightEnd` and `rope` sites.
   * Supports `detail: "low"` and `detail: "high"` (moulded column bases and capped posts) on its use.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareRopeStanchionsPart(params);
  }
}

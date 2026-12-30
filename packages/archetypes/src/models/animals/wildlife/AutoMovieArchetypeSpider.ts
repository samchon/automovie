import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { IJointedBuild } from "../../../internal/jointed-legs/IJointedBuild";
import { SPIDER_BUILD } from "../../../internal/spider-geometry/SPIDER_BUILD";
import { SPIDER_COLORS } from "../../../internal/spider-geometry/SPIDER_COLORS";
import { SPIDER_REFERENCE } from "../../../internal/spider-geometry/SPIDER_REFERENCE";
import { SPIDER_UNITS } from "../../../internal/spider-geometry/SPIDER_UNITS";
import { createSpiderArchetype } from "../../../internal/spider-geometry/createSpiderArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { declareSpiderPart } from "../../../internal/animal-parts/declareSpiderPart";

/** Declares a large ground spider standing on its eight legs. */
export namespace AutoMovieArchetypeSpider {
  /**
   * Declare a spider at rest: a fore body and an abdomen on four pairs of
   * legs whose knees stand above the back.
   *
   * The origin lies on the floor under the joint of the two bodies, and the
   * spider faces `+Z`. Every other size is an estimated share of the body's
   * length that `build` may change, down to the number of legs.
   *
   * @param params Source location, optional scene ID, the measurements and what
   *   the spider is made of.
   * @param seed Compiler seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeSpider.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSpider.Affordance,
    AutoMovieArchetypeSpider.Dimension
  > {
    return createSpiderArchetype(params, seed);
  }

  /**
   * Places and controls:
   *
   * - `<side>Leg<n>Joint1`: a leg's ball joint at the fore body, `leftLeg1`
   *   in front to `leftLeg4` behind; `+X` is left.
   * - `<side>Leg<n>Joint2`: the same leg's knee.
   * - `abdomenJoint1`: the stalk between the two bodies, which carries the
   *   abdomen.
   * - Another `build` names its joints itself.
   * - The feet are the sites and the ends `leftLeg1` to `rightLeg4`.
   */
  export type Affordance = `${string}Joint${number}`;

  /**
   * The measurements, metres except where stated:
   *
   * - `length`: the body from its front to the end of its abdomen, without
   *   the legs.
   * - `mass`: the whole spider, kilograms.
   */
  export type Dimension =
    | "length"
    | "mass";

  /** Source location, optional scene ID and the measurements. */
  export interface IParams
    extends Record<Dimension, number>, AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `spider`. */
    id?: string;

    /** What the spider is made of, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * What has a color of its own:
   *
   * - `foreBody`: the fore body.
   * - `abdomen`: the abdomen.
   * - `legs`: the legs.
   */
  export type Colored = "foreBody" | "abdomen" | "legs";

  /**
   * The bodies, limbs and joints of a spider, every length a share of its
   * body's. A field that is stated replaces the whole field of {@link BUILD}.
   */
  export type IBuild = IJointedBuild<Colored>;

  /** The build where the author states none; its sizes are estimates. */
  export const BUILD: Readonly<IBuild> = SPIDER_BUILD;

  /** The authored colors of the spider whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPIDER_COLORS;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SPIDER_UNITS;

  /** One layout to pass to {@link create}; its sizes are estimates. */
  export const REFERENCE: Readonly<Record<Dimension, number>> =
    SPIDER_REFERENCE;

  /** Parameters for the pure declarative spider part template. */
  export interface IPartParams {
    readonly length?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly legPairs?: number;
    readonly material?: string;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Declare a pure composable spider part assembly with articulated abdomen and walking legs. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareSpiderPart(params);
  }
}

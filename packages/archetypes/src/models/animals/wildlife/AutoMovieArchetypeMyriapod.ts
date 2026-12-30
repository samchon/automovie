import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { IJointedBuild } from "../../../internal/jointed-legs/IJointedBuild";
import { MYRIAPOD_BUILD } from "../../../internal/myriapod-geometry/MYRIAPOD_BUILD";
import { MYRIAPOD_COLORS } from "../../../internal/myriapod-geometry/MYRIAPOD_COLORS";
import { MYRIAPOD_REFERENCE } from "../../../internal/myriapod-geometry/MYRIAPOD_REFERENCE";
import { MYRIAPOD_UNITS } from "../../../internal/myriapod-geometry/MYRIAPOD_UNITS";
import { createMyriapodArchetype } from "../../../internal/myriapod-geometry/createMyriapodArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { declareMyriapodPart } from "../../../internal/animal-parts/declareMyriapodPart";

/** Declares a large centipede of any number of segments. */
export namespace AutoMovieArchetypeMyriapod {
  /**
   * Declare a centipede lying straight on its legs: equal body segments, the
   * first with a head and two feelers and each of the others with one pair of
   * legs.
   *
   * The front of the first segment stands over the origin and the body runs
   * along `-Z`, so a path leads it by the head. Every size beside the length is
   * an estimated share of one segment. `build` states the shares and the number
   * of segments, twelve when absent; a real centipede has more.
   *
   * @param params Source location, optional scene ID, the measurements and what
   *   the animal is made of.
   * @param seed Compiler seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeMyriapod.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeMyriapod.Affordance,
    AutoMovieArchetypeMyriapod.DrawKey
  > {
    return createMyriapodArchetype(params, seed);
  }

  /**
   * Places and controls:
   *
   * - `segment2` to the last `segment<n>`: the hinge between a segment and the
   *   one ahead, about `+Y`, the build's `bend` either way. The first segment
   *   rides the root.
   * - `<side>Leg<n>Joint1` and `<side>Leg<n>Joint2`: the hip and knee of the
   *   legs on the `n`th segment that has legs. The hip turns every way; the
   *   knee only flexes, in the leg's own upright plane.
   * - `<side>FeelerJoint1`: the root of a feeler.
   * - The feet are the sites and the ends `leftLeg1`, `rightLeg1` and so on.
   */
  export type Affordance = `segment${number}` | `${string}Joint${number}`;

  /**
   * The measurements, metres except where stated:
   *
   * - `length`: the body from its front to its last segment, without the
   *   feelers.
   * - `mass`: the whole animal, kilograms.
   */
  export type Dimension =
    | "length"
    | "mass";

  /** Measurements and structural counts checked by the model draw. */
  export type DrawKey = Dimension | "segments" | "legless";

  /** Source location, optional scene ID and the measurements. */
  export interface IParams
    extends Record<Dimension, number>, AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `myriapod`. */
    id?: string;

    /** What the animal is made of, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * What has a color of its own:
   *
   * - `body`: the segments.
   * - `limbs`: the legs and the feelers.
   */
  export type Colored = "body" | "limbs";

  /**
   * What a centipede is made of. Every length is a share of one segment's, and
   * a place is measured from the front of its segment, the feelers' from the
   * front of the first.
   */
  export interface IBuild {
    /**
     * Its body segments, the head's included.
     *
     * @type uint32
     * @minimum 1
     */
    segments: number;

    /**
     * How many of them from the front on have no legs.
     *
     * @type uint32
     */
    legless: number;

    /** The turn of each segment on the one ahead, to either side, degrees. */
    bend: number;

    /** The body's radius. */
    radius: number;

    /** The body's middle above the floor. */
    height: number;

    /** A left leg's joints from the body to the foot. */
    leg: IJointedBuild.ILimb["points"];

    /** A leg's radius. */
    legRadius: number;

    /** How far each of a leg's joints turns. */
    legJoints: IJointedBuild.ILimb["joints"];

    /** The left feeler's joints from the head to its tip. */
    feeler: IJointedBuild.ILimb["points"];

    /** A feeler's radius. */
    feelerRadius: number;

    /** How far each of a feeler's joints turns. */
    feelerJoints: IJointedBuild.ILimb["joints"];
  }

  /** The build where the author states none; its sizes are estimates. */
  export const BUILD: Readonly<IBuild> = MYRIAPOD_BUILD;

  /** The authored colors of the centipede whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = MYRIAPOD_COLORS;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<DrawKey, AutoMovieModelUnit>> =
    MYRIAPOD_UNITS;

  /** One layout to pass to {@link create}. Its sizes are estimates. */
  export const REFERENCE: Readonly<Record<Dimension, number>> =
    MYRIAPOD_REFERENCE;

  /** Parameters for the pure declarative myriapod part template. */
  export interface IPartParams {
    readonly length?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly segments?: number;
    readonly bend?: PartMeasure;
    readonly material?: string;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Declare a pure composable myriapod part assembly with keyed repeated articulated segments. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareMyriapodPart(params);
  }
}

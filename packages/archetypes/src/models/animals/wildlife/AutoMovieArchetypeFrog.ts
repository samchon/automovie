import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { FROG_BUILD } from "../../../internal/frog-geometry/FROG_BUILD";
import { FROG_COLORS } from "../../../internal/frog-geometry/FROG_COLORS";
import { FROG_REFERENCE } from "../../../internal/frog-geometry/FROG_REFERENCE";
import { FROG_UNITS } from "../../../internal/frog-geometry/FROG_UNITS";
import { createFrogArchetype } from "../../../internal/frog-geometry/createFrogArchetype";
import type { IJointedBuild } from "../../../internal/jointed-legs/IJointedBuild";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { declareFrogPart } from "../../../internal/animal-parts/declareFrogPart";

/** Declares a sitting frog with folded hind legs. */
export namespace AutoMovieArchetypeFrog {
  /**
   * Declare a frog sitting ready to hop: a round body and head, hind legs
   * folded in three bones beside it and forelegs in two.
   *
   * The frog faces `+Z` with its feet on the floor at height zero. The root
   * link is the trunk, whose centre stands 0.32 of the length above the floor.
   * Every other size is an estimated share of the length that `build` may
   * change.
   *
   * @param params Source location, optional scene ID, the measurements and what
   *   the frog is made of.
   * @param seed Compiler seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeFrog.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFrog.Affordance,
    AutoMovieArchetypeFrog.Dimension
  > {
    return createFrogArchetype(params, seed);
  }

  /**
   * Places and controls:
   *
   * - `<side>HindJoint1` to `<side>HindJoint3`: the hip, knee and ankle of a
   *   hind leg; `+X` is left.
   * - `<side>ForeJoint1` and `<side>ForeJoint2`: the shoulder and elbow of a
   *   foreleg.
   * - Another `build` names its joints itself.
   * - The feet are the sites and the ends `leftHind`, `rightHind`, `leftFore`
   *   and `rightFore`.
   */
  export type Affordance = `${string}Joint${number}`;

  /**
   * The measurements, metres except where stated:
   *
   * - `length`: from the snout to the vent.
   * - `mass`: the whole frog, kilograms.
   */
  export type Dimension =
    | "length"
    | "mass";

  /** Source location, optional scene ID and the measurements. */
  export interface IParams
    extends Record<Dimension, number>, AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `frog`. */
    id?: string;

    /** What the frog is made of, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * What has a color of its own:
   *
   * - `skin`: the trunk, the head and the legs.
   * - `eyes`: the eyes.
   */
  export type Colored = "skin" | "eyes";

  /**
   * The bodies, limbs and joints of a frog, every length a share of its own. A
   * field that is stated replaces the whole field of {@link BUILD}.
   */
  export type IBuild = IJointedBuild<Colored>;

  /**
   * The build where the author states none, with the source of its joints'
   * freedoms; its sizes are estimates.
   */
  export const BUILD: Readonly<IBuild> = FROG_BUILD;

  /** The authored colors of the frog whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = FROG_COLORS;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    FROG_UNITS;

  /** One layout to pass to {@link create}; its sizes are estimates. */
  export const REFERENCE: Readonly<Record<Dimension, number>> =
    FROG_REFERENCE;

  /** Parameters for the pure declarative frog part template. */
  export interface IPartParams {
    readonly length?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly material?: string;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Declare a pure composable frog part assembly with articulated fore and hind legs. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareFrogPart(params);
  }
}

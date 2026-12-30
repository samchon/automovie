import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { CRAB_BUILD } from "../../../internal/crab-geometry/CRAB_BUILD";
import { CRAB_COLORS } from "../../../internal/crab-geometry/CRAB_COLORS";
import { CRAB_REFERENCE } from "../../../internal/crab-geometry/CRAB_REFERENCE";
import { CRAB_UNITS } from "../../../internal/crab-geometry/CRAB_UNITS";
import { createCrabArchetype } from "../../../internal/crab-geometry/createCrabArchetype";
import type { IJointedBuild } from "../../../internal/jointed-legs/IJointedBuild";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { declareCrabPart } from "../../../internal/animal-parts/declareCrabPart";

/** Declares a shore crab standing on its eight walking legs. */
export namespace AutoMovieArchetypeCrab {
  /**
   * Declare a crab at rest: a broad shell on four pairs of walking legs, with
   * two raised claws and two eyes.
   *
   * The origin lies on the floor under the shell and the eyes look toward
   * `+Z`. The crab walks sideways along `X`. Every other size is a share of the
   * shell's width that `build` may change, down to the number of legs: a
   * lobster is a crab with other bodies and limbs. The claws rest shut.
   *
   * @param params Source location, optional scene ID, the measurements and what
   *   the crab is made of.
   * @param seed Compiler seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeCrab.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCrab.Affordance,
    AutoMovieArchetypeCrab.Dimension
  > {
    return createCrabArchetype(params, seed);
  }

  /**
   * Places and controls:
   *
   * - `<side>Leg<n>Joint1`: a walking leg's ball joint at the shell,
   *   `leftLeg1` in front to `leftLeg4` behind; `+X` is left.
   * - `<side>Leg<n>Joint2`: the same leg's knee.
   * - `<side>ClawJoint1` and `<side>ClawJoint2`: the root of a claw's arm and
   *   its elbow, which carries the claw.
   * - `<side>ClawJoint3`: the hinge that opens the claw's outer finger.
   * - Another `build` names its joints itself.
   * - The feet are the sites and the ends `leftLeg1` to `rightLeg4`.
   */
  export type Affordance = `${string}Joint${number}`;

  /**
   * The measurements, metres except where stated:
   *
   * - `width`: the shell from side to side.
   * - `mass`: the whole crab, kilograms.
   */
  export type Dimension =
    | "width"
    | "mass";

  /** Source location, optional scene ID and the measurements. */
  export interface IParams
    extends Record<Dimension, number>, AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `crab`. */
    id?: string;

    /** What the crab is made of, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * What has a color of its own:
   *
   * - `shell`: the shell.
   * - `claws`: the claws.
   * - `legs`: the walking legs.
   * - `eyes`: the eyes.
   */
  export type Colored =
    | "shell"
    | "claws"
    | "legs"
    | "eyes";

  /**
   * The bodies, limbs and joints of a crab, every length a share of its width.
   * A field that is stated replaces the whole field of {@link BUILD}.
   */
  export type IBuild = IJointedBuild<Colored>;

  /** The shore crab's build, with the measured values' source. */
  export const BUILD: Readonly<IBuild> = CRAB_BUILD;

  /** The authored colors of the crab whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = CRAB_COLORS;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    CRAB_UNITS;

  /** One layout to pass to {@link create}; its sizes are estimates. */
  export const REFERENCE: Readonly<Record<Dimension, number>> =
    CRAB_REFERENCE;

  /** Sizes and appearance of a crab standing over its ground frame. */
  export interface IPartParams {
    /** Shell width in metres, 0.08 by default. All limb dimensions follow it. */
    readonly width?: PartMeasure;
    /** Mass of the whole assembly in kilograms, 0.15 by default. */
    readonly massKg?: PartMeasure;
    /** Positive whole number of walking pairs, four by default. */
    readonly legPairs?: number;
    /** Shell, leg and claw material, chitin by default. */
    readonly material?: string;
    /** Optional replacement for the shell drawing. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /**
   * Mount the shell above `base` with its claws toward +Z and its left side at +X.
   *
   * Each numbered leg has two hinge controls and a foot site. A lone pair stands
   * at the front. Each claw has three hinges. The `ClawTip` site on each side
   * stays on its palm while the `FingerTip` port travels with the third hinge.
   * The shell offers its upper face as `top`.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareCrabPart(params);
  }
}

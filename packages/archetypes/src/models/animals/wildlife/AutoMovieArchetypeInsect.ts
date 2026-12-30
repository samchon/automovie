import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { INSECT_BANDS } from "../../../internal/insect-geometry/INSECT_BANDS";
import { INSECT_BUILD } from "../../../internal/insect-geometry/INSECT_BUILD";
import { INSECT_COLORS } from "../../../internal/insect-geometry/INSECT_COLORS";
import { INSECT_UNITS } from "../../../internal/insect-geometry/INSECT_UNITS";
import { declareInsect } from "../../../internal/insect-geometry/declareInsect";
import type { IJointedBuild } from "../../../internal/jointed-legs/IJointedBuild";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { declareInsectPart } from "../../../internal/animal-parts/declareInsectPart";

/** Constructs an insect, a honey bee when nothing else is stated. */
export namespace AutoMovieArchetypeInsect {
  /**
   * A worker honey bee (Apis mellifera) standing on its six jointed legs, head
   * toward `+Z`, the floor at `Y = 0` under its thorax, its wings spread level at
   * mid-stroke.
   *
   * The body is a head and a thorax ball and an abdomen tapering to the sting,
   * over the drawn length. Each side's forewing and hindwing, which hook together
   * in flight, ride one hinge at the wing's root about the vertical: positive
   * travel sweeps the wings back, to 90 degrees folded over the abdomen, and
   * negative travel sweeps them forward to the stroke's front end, 45 degrees.
   * Folded together, the left and the right wings lie in one plane and overlap.
   *
   * `build` makes another insect of it, with its own legs and pairs of wings, and
   * `sizes: "specimen"` takes another length and mass than the bee's.
   *
   * @param params Source location, optional model id, fixed dimensions and what
   *   the insect is made of.
   * @param seed Draws unfixed banded dimensions.
   * @returns The insect's model declaration.
   */
  export function create(
    params: AutoMovieArchetypeInsect.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeInsect.Affordance,
    AutoMovieArchetypeInsect.Dimension
  > {
    return declareInsect(params, seed);
  }

  /**
   * Places and controls:
   *
   * - `leftWing`, `rightWing`: each side's wing hinge at the wing's root, its
   *   `+Y` up on the left and down on the right so that positive travel sweeps
   *   either wing back. Another pair of a `build` takes its own name.
   * - `<side>Leg<n>Joint1`: a leg's ball joint at the thorax, `leftLeg1` in front
   *   to `leftLeg3` behind; `+X` is left.
   * - `<side>Leg<n>Joint2`: the same leg's knee.
   * - The feet are the sites and the ends `leftLeg1` to `rightLeg3`.
   */
  export type Affordance =
    | `${"left" | "right"}${string}Wing`
    | `${string}Joint${number}`;

  /** Head to sting, metres, and the mass, kilograms. */
  export type Dimension = "length" | "mass";

  /** Source location, optional model id and fixed dimensions. */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** The scene model id, which defaults to insect. */
    id?: string;

    /**
     * Whether the length and the mass are the honey bee's published ones or a
     * specimen's, which the author states; published when absent.
     */
    sizes?: "published" | "specimen";

    /** What the insect is made of, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * What has a color of its own:
   *
   * - `body`: the head and the thorax with the scales over the wings' roots.
   * - `abdomen`: the abdomen.
   * - `limbs`: the legs and the antennae.
   * - `wings`: the wings.
   */
  export type Colored =
    | "body"
    | "abdomen"
    | "limbs"
    | "wings";

  /**
   * The bodies, limbs, joints and wings of an insect, every length a share of its
   * body's. A field that is stated replaces the whole field of {@link BUILD}.
   */
  export interface IBuild extends IJointedBuild<Colored> {
    /** The pairs of wings: one of a bee, two of a dragonfly, none of an ant. */
    wings: readonly IWings[];
  }

  /** The wings of the left side, and their mirror image on the right. */
  export interface IWings {
    /** The hinge's name after its side; it ends with `Wing`. */
    id: `${string}Wing`;

    /** The hinge at the left wing's root. */
    root: IJointedBuild.Point;

    /**
     * The blades the hinge carries, each under the one before it.
     *
     * @minItems 1
     */
    blades: readonly IBlade[];

    /** Every blade's thickness. */
    thickness: number;

    /** The greatest turn back from the wing held straight out, degrees. */
    back: number;

    /** The greatest turn ahead from there, degrees. */
    ahead: number;

    /** Which of the insect's colors the blades have, or one of their own as `#rrggbb`. */
    color: Colored | `#${string}`;

    /** How opaque they are, from 0 to 1. */
    opacity: number;
  }

  /** One flat blade of a wing. */
  export interface IBlade {
    /** Its name after its side. */
    id: string;

    /**
     * The left one's corners in order round it, from the hinge.
     *
     * @minItems 3
     */
    outline: readonly (readonly [out: number, ahead: number])[];
  }

  /** The honey bee's build; its sizes are estimates. */
  export const BUILD: Readonly<IBuild> = INSECT_BUILD;

  /** The authored colors of the honey bee whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = INSECT_COLORS;

  /** Units of the dimensions. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    INSECT_UNITS;

  /** The worker honey bee's bands, with their sources. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieModelBand>> =
    INSECT_BANDS;

  /** Body size, walking pairs and optional wings of a standing insect. */
  export interface IPartParams {
    /** Body length in metres, 0.014 by default. */
    readonly length?: PartMeasure;
    /** Total mass in kilograms, 0.0001 by default. */
    readonly massKg?: PartMeasure;
    /** Nonnegative whole number of wing pairs, one by default. */
    readonly wingPairs?: number;
    /** Positive whole number of walking pairs, three by default. */
    readonly legPairs?: number;
    /** Body and legs, chitin by default. Wings retain their own material. */
    readonly material?: string;
    /** Optional replacement for the thorax drawing. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /**
   * Mount both sets of limbs on the thorax. A single pair uses `leftWing`
   * and `rightWing`. Multiple pairs use numbers starting at one. Each wing
   * exposes a tip port and a hinge from −45° to 90°. With zero pairs the
   * walking legs retain their numbered hinges and foot sites.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareInsectPart(params);
  }
}

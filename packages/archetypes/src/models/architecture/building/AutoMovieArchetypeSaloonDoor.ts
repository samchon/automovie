import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelOption,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { IDeclareSaloonDoorPartParams } from "../../../internal/architecture-parts/IDeclareSaloonDoorPartParams";
import { declareSaloonDoorPart } from "../../../internal/architecture-parts/declareSaloonDoorPart";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { SALOON_DOOR_BANDS } from "../../../internal/building-openings/SALOON_DOOR_BANDS";
import { SALOON_DOOR_BUILD } from "../../../internal/building-openings/SALOON_DOOR_BUILD";
import { SALOON_DOOR_OPENINGS } from "../../../internal/building-openings/SALOON_DOOR_OPENINGS";
import { SALOON_DOOR_UNITS } from "../../../internal/building-openings/SALOON_DOOR_UNITS";
import { createSaloonDoorArchetype } from "../../../internal/building-openings/createSaloonDoorArchetype";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Constructs paired swinging saloon door leaves in a fixed passage. */
export namespace AutoMovieArchetypeSaloonDoor {
  /**
   * Build two independently hinged leaves across a selected opening.
   *
   * Each leaf swings forward and back by the build's `swing`, 125 degrees where
   * none is stated, and stays where it is put. Its front push surface
   * travels with that leaf. The fixed `passage` spans from Y zero to the top of
   * the closed leaves.
   *
   * @param params Optional catalogue opening, scene ID and finite leaf height,
   *   thickness, floor gap or mass. The ID defaults to `saloonDoor`.
   * @param seed Compiler seed for free measurements and options. Supply all
   *   free inputs when no enclosing seed is available.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeSaloonDoor.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSaloonDoor.Affordance,
    AutoMovieArchetypeSaloonDoor.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createSaloonDoorArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.saloonDoor,
    );
  }

  /**
   * The affordance ids. The doors hang in the plane `Z = 0` with their front
   * toward `+Z`:
   *
   * - `leftLeaf`, `rightLeaf`: each leaf's hinge at the opening's `+X` and `-X`
   *   jamb, halfway up the leaf and in the middle of its thickness, its `+Y` the
   *   vertical axis and its `+X` along the leaf toward the middle. Each swings
   *   on its own either way, so a person passes from the front or the back.
   * - `leftPush`, `rightPush`: the middle of each leaf's front face, where a hand
   *   or shoulder pushes it open, a surface whose `+Y` points out along `+Z` at
   *   rest, the leaf's width across and its `height` tall. Each rides
   *   its leaf's hinge.
   * - `passage`: the doorway itself, an unrotated aperture at the floor's middle,
   *   the catalogue `opening` wide and tall from the floor to the closed
   *   leaves' top (`gap` plus `height`).
   */
  export type Affordance =
    | "leftLeaf"
    | "rightLeaf"
    | "leftPush"
    | "rightPush"
    | "passage";

  /**
   * Catalogue opening width, leaf height, thickness and floor gap in metres,
   * and paired mass in kilograms.
   */
  export type Dimension = "opening" | "height" | "thickness" | "gap" | "mass";

  /**
   * Metres for the selected opening and leaf dimensions, and kilograms for
   * mass.
   */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SALOON_DOOR_UNITS;

  /** Catalogue clear-width labels `30in`, `32in` and `36in`. */
  export type Opening = keyof typeof SALOON_DOOR_OPENINGS;

  /**
   * Clear width in metres for each opening label.
   */
  export const OPENINGS: Readonly<
    Record<Opening, IAutoMovieModelOption<Dimension>>
  > = SALOON_DOOR_OPENINGS;

  /** Optional opening size, scene ID and applicable finite leaf measurements. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    readonly location?: IAutoMovieCompilerLocation;
    gap: number;
    mass: number;

    /** Selects the catalogue clear width. */
    size?: Opening;

    /** Scene object ID, defaulting to `saloonDoor`. */
    id?: string;

    /**
     * Whether the sizes are the catalogue's or a specimen's of the author's own,
     * who then states `opening`, `height` and `thickness`; the catalogue's when
     * absent.
     */
    sizes?: "published" | "specimen";

    /** What the doors are made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** Color of the leaves, as `#rrggbb`; an authored one when absent. */
    color?: string;
  }

  /** What a pair of saloon doors is made to, metres unless stated. */
  export interface IBuild {
    /** Degrees a leaf swings either way. */
    swing: number;

    /** What stays free between a leaf and its jamb. */
    jamb: number;

    /** What stays free between the two leaves. */
    meeting: number;

    /** What brings a leaf that is let go back to the middle. */
    spring: ISpring;
  }

  /** A leaf's spring hinge. */
  export interface ISpring {
    /** Moment that draws the leaf back, newton metres per radian. */
    stiffness: number;

    /** Moment that slows it, newton metres per radian per second. */
    damping: number;

    /** Moment below which a leaf at rest does not start, newton metres. */
    friction: number;
  }

  /** The build the doors take where the author states none. */
  export const BUILD: Readonly<IBuild> = SALOON_DOOR_BUILD;

  /**
   * Catalogue height and thickness for the paired
   * leaves.
   */
  export const BANDS: Readonly<
    Record<"height" | "thickness", IAutoMovieModelValue>
  > = SALOON_DOOR_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    size: kindsOf<Opening>(SALOON_DOOR_OPENINGS),
  } as const;

  /** Reference floor clearance and mass in metres and kilograms. */
  export const REFERENCE = { gap: 0.4572, mass: 8 } as const;

  /** Parameters for declaring paired saloon doors as a reusable part. */
  export type IPartParams = IDeclareSaloonDoorPartParams;

  /**
   * Declare paired swinging saloon doors as a composable part with opposite-signed
   * `leftLeaf`/`rightLeaf` hinges, spring return, `leftPush`/`rightPush` sites and
   * clear `passage`. Pass `detail: "high"` on `AutoMovieArchetypePart.use(...)`
   * for framed recessed panels.
   */
  export function part(
    params: IPartParams = {},
  ): IAutoMoviePartAssembly {
    return declareSaloonDoorPart(params);
  }
}

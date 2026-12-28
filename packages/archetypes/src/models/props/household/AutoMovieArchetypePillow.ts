import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { declarePillowPart } from "../../../internal/household-parts/declarePillowPart";
import { PILLOW_BUILD } from "../../../internal/pillow/PILLOW_BUILD";
import { PILLOW_REFERENCE } from "../../../internal/pillow/PILLOW_REFERENCE";
import { PILLOW_UNITS } from "../../../internal/pillow/PILLOW_UNITS";
import { createPillowArchetype } from "../../../internal/pillow/createPillowArchetype";

/** Declares a bed pillow or a throw cushion. */
export namespace AutoMovieArchetypePillow {
  /**
   * Declare a pillow lying on its broad face, its width along `X` and depth
   * along `Z`. The model's left corner stands toward `+X`, the corner grips at
   * the `+Z` side.
   *
   * @param params Source location, required `kind`, optional scene ID and any
   *   measurement other than the kind's own.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypePillow.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePillow.Affordance,
    AutoMovieArchetypePillow.Dimension
  > {
    return createPillowArchetype(params, seed);
  }

  /**
   * Contact places of a pillow:
   *
   * - `restFace`: the upper broad face, where a head or cheek rests.
   * - `centerHug`: the lower broad face, pressed to a chest or lap when lifted.
   * - `leftCornerGrip`, `rightCornerGrip`: the two `+Z` corners, pinched from
   *   above and below just inside the seam.
   *
   * The form is the pillow's unloaded one. How far it sinks under a head or a
   * hand is what `squeeze` in {@link IParams} states.
   */
  export type Affordance =
    | "restFace"
    | "centerHug"
    | "leftCornerGrip"
    | "rightCornerGrip";

  /**
   * Measurements in metres except `mass` in kilograms: `width` across X,
   * `length` along Z, middle `thickness` and the `seam` height.
   */
  export type Dimension = "width" | "length" | "thickness" | "seam" | "mass";

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    PILLOW_UNITS;

  /**
   * Source location, kind and the authored measurements; one left out is the
   * kind's in {@link REFERENCE}.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which pillow: it gives every size, the name and the color left out. */
    kind: Kind;

    /** What it is called, such as a bolster; the kind's name when absent. */
    name?: string;

    /** Color of the cover, as `#rrggbb`; the kind's when absent. */
    color?: string;

    /** Scene object ID, defaulting to `pillow`. */
    id?: string;

    /**
     * How deep an indenter sank into this pillow at each load. Without it the
     * pillow is rigid.
     */
    squeeze?: IAutoMovieModelYieldSqueeze;

    /** How it is stuffed; what is absent is as in {@link BUILD}. */
    build?: Partial<IBuild>;
  }

  /** How a pillow is stuffed and where its corners are taken. */
  export interface IBuild {
    /** How its two broad faces swell out from the seam. */
    swelling: ISwelling;

    /**
     * Where fingers pinch a corner, of the width and of the length from the
     * middle: less than 0.5, where the seam is.
     */
    corner: number;
  }

  /** The swelling of the broad faces, the same along `X` and `Z`. */
  export interface ISwelling {
    /** From the middle, `at` 0, out to a side, `at` 1; at least two rows. */
    rows: readonly ISwellingRow[];

    /** Share of the swelling that the filling keeps along the two `X` sides. */
    side: number;
  }

  /** The faces at one place between the middle and a side. */
  export interface ISwellingRow {
    /** The place, of the way from the middle to the side. */
    at: number;

    /** Share of the full swelling there. */
    rise: number;
  }

  /** The build where the author states none; its sizes are estimates. */
  export const BUILD: Readonly<IBuild> = PILLOW_BUILD;

  /**
   * The pillow kinds:
   *
   * - `bed`: a sleeping pillow.
   * - `throwCushion`: a square or lumbar sofa cushion.
   */
  export type Kind = "bed" | "throwCushion";

  /** Lists the kind values accepted by `create`. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    bed: true,
    throwCushion: true,
  });

  /** No kind has a sourced sampling range. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { bed: {}, throwCushion: {} };

  /**
   * What each kind measures where its author says nothing. The sizes are
   * estimates that an author can state over.
   */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Record<Dimension, number>>>
  > = PILLOW_REFERENCE;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a pillow is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Which pillow of {@link REFERENCE} it is; `bed` when absent. */
    readonly kind?: Kind;

    /** Mass of the pillow, kilograms. Absent, the kind's reference mass or by its filling density. */
    readonly kg?: number;

    /** Color of the cover, as `#rrggbb`; the kind's when absent. */
    readonly color?: string;

    /** Indentation curve under load; rigid when absent. */
    readonly squeeze?: IAutoMovieModelYieldSqueeze;

    /** How it is stuffed; what is absent is as in {@link BUILD}. */
    readonly build?: Partial<IBuild>;
  }

  /**
   * Declare a stuffed pillow lying on its broad face at the origin.
   *
   * It has `restFace`, `centerHug`, `leftCornerGrip` and `rightCornerGrip`, each also a port.
   *
   * @param params The kind and what differs from its {@link REFERENCE}.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declarePillowPart(params, REFERENCE, BUILD);
  }
}

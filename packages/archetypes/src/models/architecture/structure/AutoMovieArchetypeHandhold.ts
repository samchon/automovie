import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelOption,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareHandholdPart } from "../../../internal/architecture-parts/declareHandholdPart";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { HANDHOLD_BANDS } from "../../../internal/building-access/HANDHOLD_BANDS";
import { HANDHOLD_BUILD } from "../../../internal/building-access/HANDHOLD_BUILD";
import { HANDHOLD_COLORS } from "../../../internal/building-access/HANDHOLD_COLORS";
import { HANDHOLD_STRAPS } from "../../../internal/building-access/HANDHOLD_STRAPS";
import { HANDHOLD_UNITS } from "../../../internal/building-access/HANDHOLD_UNITS";
import { createHandholdArchetype } from "../../../internal/building-access/createHandholdArchetype";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** What a standing rider holds: a pole, or a strap on an overhead rail. */
export namespace AutoMovieArchetypeHandhold {
  /**
   * The kinds of handhold:
   *
   * - `pole`: an upright pole from the floor to the overhead rail.
   * - `strap`: a strap loop hanging from the overhead rail.
   */
  export type Kind = "pole" | "strap";

  /**
   * The affordance ids:
   *
   * - `pole`: an upright pole, a bar along `+Y`.
   * - `rail`: the overhead rail a strap hangs from, a bar along `X`.
   * - `strap`: the strap's loop foot, a handle hooked by the fingers through the
   *   loop; it rides `swing`.
   * - `swing`: the hinge a strap swings by about the rail, a positive turn toward
   *   `+Z`.
   */
  export type Affordance = "pole" | "rail" | "strap" | "swing";

  /**
   * The dimensions, metres unless stated:
   *
   * - `height`: the pole's top, or the overhead rail's height, above the floor.
   * - `diameter`: the pole's or the rail's section.
   * - `length`: a strap's from the rail to its loop's foot, its model's.
   * - `run`: the overhead rail span a strap hangs from.
   * - `tape`: the strap tape's square cross-section width and thickness.
   * - `mass`: kilograms; a pole's is its author's and a strap's is its model's.
   */
  export type Dimension =
    | "height"
    | "diameter"
    | "length"
    | "run"
    | "tape"
    | "mass";

  /**
   * The straps read: HAPPICH's 625 and 673 mm straps, each with its three
   * clamping pieces' masses.
   */
  export type Strap = keyof typeof HANDHOLD_STRAPS;

  /**
   * The parameters: the kind, required authored dimensions for that kind
   * (`mass` for `pole`; `run` and `tape` for `strap`), and any banded dimension
   * fixed to a value inside its band.
   */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    readonly location?: IAutoMovieCompilerLocation;

    /** Which handhold. */
    kind: Kind;

    /** A strap's model; drawn from the seed when absent. A pole has none. */
    strap?: Strap;

    /** The model's id, unique in a scene; `handhold` when absent. */
    id?: string;

    /**
     * Whether the sizes are those read or a specimen's of the author's own, who
     * then states `height`, `diameter` and `mass`, and a strap's `length`; those
     * read when absent.
     */
    sizes?: "published" | "specimen";

    /** What a strap is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What a hanging strap is made to, metres unless stated. */
  export interface IBuild {
    /** The height of its loop. */
    loop: number;

    /** The width of the loop at its foot, which is the grip's length. */
    opening: number;

    /** The thickness of the clamp round the rail. */
    clamp: number;

    /** The clamp's width along the rail, in widths of the tape that it holds. */
    clampWidth: number;

    /** Degrees it swings either way. */
    swing: number;

    /**
     * Degrees its tape bends either way along the rail, over its whole length.
     *
     * @exclusiveMinimum 0
     */
    give: number;
  }

  /** The build a strap takes where the author states none. */
  export const BUILD: Readonly<IBuild> = HANDHOLD_BUILD;

  /**
   * What of a handhold has a color of its own:
   *
   * - `pole`: a pole.
   * - `rail`: the rail a strap hangs on.
   * - `strap`: a strap, its clamp and its grip.
   */
  export type Colored = "pole" | "rail" | "strap";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = HANDHOLD_COLORS;

  /**
   * A handhold a standing passenger holds in a bus or a train: an upright pole,
   * or a strap hanging from the overhead rail.
   *
   * The pole stands on the floor at the origin up to the overhead rail's
   * height; its `pole` contact is the whole pole, an upright bar. A strap hangs
   * from a short run of the overhead rail along `X` above the origin, its
   * loop's foot the strap's length below the rail; its `rail` contact is the
   * overhead rail, a bar, and `strap` the loop's foot, a handle. The strap swings
   * about the rail, and its tape bends along the rail.
   *
   * @param params The kind, required authored dimensions, optional strap model
   *   and any banded dimension the author fixes.
   * @param seed Compiler seed for free measurements and options. Supply all
   *   free inputs when no enclosing seed is available.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeHandhold.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHandhold.Affordance,
    AutoMovieArchetypeHandhold.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createHandholdArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.handhold,
    );
  }

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    pole: true,
    strap: true,
  });

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = HANDHOLD_UNITS;

  /**
   * The straps read, metres and kilograms, each with its length and its mass
   * with one of its clamping pieces: HAPPICH Halteschlaufen / Straps catalogue
   * (02/2018): straps 625 mm long for mounting without a rotary catch lock (p.
   * 76) and 673 mm with one (p. 78), each +/-4 mm, weighing 100, 125 or 150 g
   * and 110, 135 or 160 g by clamping piece, the loop 200 mm
   * (https://www.hug-technik.com/media/e0/f3/9f/1688027593/2.8.4._Halteschlaufen.pdf).
   */
  export const STRAPS: Readonly<
    Record<Strap, IAutoMovieModelOption<Dimension>>
  > = HANDHOLD_STRAPS;

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = HANDHOLD_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Reference measurements for each kind, in metres and kilograms. */
  export const REFERENCE = {
    pole: { mass: 3 },
    strap: { run: 0.4, tape: 0.02 },
  } as const;

  /** Parameters for declaring a transit grab pole or hanging strap as a reusable part. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Handhold kind (`"pole"` or `"strap"`). Defaults to `"pole"`. */
    readonly kind?: Kind;

    /** Published strap catalogue option when `kind === "strap"`. */
    readonly strap?: Strap;

    /** `"published"` (default) uses catalogue/band figures; `"specimen"` takes authored measures. */
    readonly sizes?: "published" | "specimen";

    /** Strap geometry overrides over {@link BUILD}. */
    readonly build?: Partial<IBuild>;

    /** Colors in place of the authored ones, by part. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a transit grab pole (`pole` site) or hanging strap (`rail`/`strap` sites and `swing` control).
   * Supports `detail: "low"` and `detail: "high"` (flanged pole, eased clamp and pulled rail/grip) on its use.
   */
  export function part(params: IPartParams = { kind: "pole" }): IAutoMoviePartAssembly {
    return declareHandholdPart(params);
  }
}

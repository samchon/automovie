import type {
  AutoMovieModelMaterial,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { PALETTE_FORMS } from "../../../internal/handheld-accessories/PALETTE_FORMS";
import { PALETTE_KINDS } from "../../../internal/handheld-accessories/PALETTE_KINDS";
import { createPaletteArchetype } from "../../../internal/handheld-accessories/createPaletteArchetype";
import { drawPaletteBoard } from "../../../internal/handheld-accessories/drawPaletteBoard";
import { declarePalettePart } from "../../../internal/table-prop-parts/declarePalettePart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A flat board held by one edge, on the thumb through a hole or pinched. */
export namespace AutoMovieArchetypePalette {
  /**
   * A flat board held by one edge: a painter's palette on the thumb, a piece of
   * cloth pinched at its edge while it is sewn, or a ribbon's length stretched
   * for a ceremonial cut.
   *
   * The board lies in `XZ` centred on the origin, its upper face up. `grip` is
   * where the holding hand takes it: a palette's thumb hole near its `-X` edge,
   * a cloth's `-X` edge between thumb and fingers. `face` is its upper face,
   * the working surface, `width` along `X` and `depth` along `Z` a hand's
   * breadth in from the hold.
   *
   * Use `detail: "high"` to show a painter's palette oval, with the hollow for the fingers
   * beside its thumb hole. Cloth and ribbon stay as they are.
   *
   * @param params Source location, kind, own sizes and optional scene id.
   * @returns The board declaration and its contacts in metres.
   */
  export function create(
    params: AutoMovieArchetypePalette.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePalette.Affordance,
    AutoMovieArchetypePalette.Dimension
  > {
    const { detail, ...board } = params;
    const model = createPaletteArchetype(board);
    return dressModel(model, detail, [], () => drawPaletteBoard(model.parts));
  }

  /**
   * The kinds:
   *
   * - `palette`: a painter's hand palette held on the thumb.
   * - `cloth`: a piece of cloth pinched at its edge while it is sewn.
   * - `ribbon`: a ribbon stretched for a ceremonial cut.
   */
  export type Kind = "palette" | "cloth" | "ribbon";

  /** Every kind. */
  export const KINDS: readonly Kind[] = PALETTE_KINDS;

  /** What each kind is built of where its author says nothing. */
  export const FORMS: Readonly<Record<Kind, Readonly<IForm>>> = PALETTE_FORMS;

  /** What a board is built of and how the hand holds it. */
  export interface IForm {
    /**
     * Whether the thumb goes through a hole of `thumbHole` in it. A board without
     * one is pinched at its edge.
     */
    hole: boolean;

    /** What it is made of. */
    material: AutoMovieModelMaterial;

    /** Its colour, as `#rrggbb`. */
    color: string;
  }

  /**
   * The affordance ids. The board lies flat in `XZ`, centred on the origin with
   * its upper face up:
   *
   * - `grip`: where the holding hand takes the board, on its underside `inset`,
   *   4 cm unless stated, in from the `-X` edge: a palette's thumb hole, or a
   *   cloth's or ribbon's edge pinched between thumb and fingers. It is a handle
   *   `holdLength`, 5 cm unless stated, long, held in a
   *   precision grip across the board's thickness, framed with `+Y` down and
   *   `+X` along `+Z`; the grasp exists at one turn only.
   * - `face`: the upper face, the working surface, an unrotated frame with `+Y`
   *   up. It spans the board's `width` less the band `held`, 10 cm unless stated,
   *   along `X`, set toward `+X` away from the hold, and its whole `depth` along
   *   `Z`.
   */
  export type Affordance = "grip" | "face";

  /** The board's sizes and mass; only one with a hole has a `thumbHole`. */
  export type Dimension = keyof ISize;

  /** Source location, kind and scene id. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    /** Authoring source location. */
    location?: IAutoMovieCompilerLocation;

    /** Which board. */
    kind: Kind;

    /** What differs from the kind's build in {@link FORMS}. */
    form?: Readonly<Partial<IForm>>;

    /** Its color in place of its form's, as `#rrggbb`. */
    color?: string;

    /** Sizes that differ from the kind's estimated ones. */
    fixed?: Readonly<Partial<ISize>>;

    /** What was measured of the cloth of a board without a hole; absent, it lies stiff. */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /** The model's id, unique in a scene; the kind when absent. */
    id?: string;
  }

  /** A board's size, metres and kilograms. */
  export interface ISize {
    /** The board's extent along `X`, from the held edge across, metres. */
    width: number;

    /** The board's extent along `Z`, metres. */
    depth: number;

    /** The board's thickness along `Y`, metres, which the holding hand pinches. */
    thickness: number;

    /** Breadth along `X` at the held edge that the working face leaves to the hand, metres. */
    held: number;

    /** From the held edge to the hold, metres. */
    inset: number;

    /** The hold's length along `Z`, metres. */
    holdLength: number;

    /** Diameter of the thumb hole, metres. */
    thumbHole?: number;

    /** The board's mass, kilograms. */
    mass: number;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a palette, cloth or ribbon board is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Which kind; `palette` when absent. */
    readonly kind?: Kind;

    /** What differs from {@link FORMS}. */
    readonly form?: Readonly<Partial<IForm>>;

    /** Color override as `#rrggbb`. */
    readonly color?: string;

    /** Measured cloth properties for a board without a hole. */
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /** Mass of the board, kilograms. */
    readonly kg?: number;
  }

  /**
   * Declare a flat painter's palette, cloth or ribbon centred on the origin with `grip` and `face`.
   *
   * @param params The kind and what differs from its reference sizes.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declarePalettePart(params);
  }
}

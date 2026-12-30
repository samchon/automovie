import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { BEAN_BAG_PROFILE } from "../../internal/floor-cushion/BEAN_BAG_PROFILE";
import { BEAN_BAG_SLUMP } from "../../internal/floor-cushion/BEAN_BAG_SLUMP";
import { FLOOR_CUSHION_BUILD } from "../../internal/floor-cushion/FLOOR_CUSHION_BUILD";
import { FLOOR_CUSHION_COLORS } from "../../internal/floor-cushion/FLOOR_CUSHION_COLORS";
import { FLOOR_CUSHION_REFERENCE } from "../../internal/floor-cushion/FLOOR_CUSHION_REFERENCE";
import { FLOOR_CUSHION_UNITS } from "../../internal/floor-cushion/FLOOR_CUSHION_UNITS";
import { createFloorCushionArchetype } from "../../internal/floor-cushion/createFloorCushionArchetype";
import { declareFloorCushionPart } from "../../internal/part-templates/furniture/declareFloorCushionPart";

/** Declares a zabuton, a pouf or a bean bag. */
export namespace AutoMovieArchetypeFloorCushion {
  /**
   * Declare a floor cushion standing on the floor with its sitter facing `+Z`.
   *
   * @param params Source location, required `kind`, optional scene ID and the
   *   authored measurements of that kind.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeFloorCushion.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFloorCushion.Affordance,
    AutoMovieArchetypeFloorCushion.Dimension
  > {
    return createFloorCushionArchetype(params, seed);
  }

  /**
   * Contact places of a floor cushion:
   *
   * - `seat`: the sitting surface, the frame at its front edge facing `+Z`.
   * - `edgeGrip`: at the `+X` side, the zabuton's edge pinched just inside its
   *   seam, or the carry handle of a pouf or bean bag held in the whole hand.
   * - `backBolster`: the front of the bean bag's bolster above the seat, square
   *   to its sloping face.
   *
   * - `bolsterSink`: the bolster's way down with a bean bag whose `laden` outline is
   *   stated; the channel `load` moves it.
   *
   * The form is the cushion's unloaded one. How far the seat sinks under a
   * sitter is what `squeeze` in {@link ICommonParams} states.
   */
  export type Affordance = "seat" | "edgeGrip" | "backBolster" | "bolsterSink";

  /** Measurements of a zabuton, in metres. */
  export type ZabutonDimension = "width" | "length" | "thickness" | "seam";

  /** Measurements of the carry handle at the `+X` side, in metres. */
  export type HandleDimension =
    | "handleSpan"
    | "handleReach"
    | "handleThickness";

  /** Measurements of a pouf, in metres, its `diameter` without the handle. */
  export type PoufDimension =
    | "diameter"
    | "height"
    | "edgeRadius"
    | HandleDimension;

  /**
   * Measurements of a bean bag, in metres: the largest `diameter` of the
   * slumped bag without its handle, the seat `height` and the back bolster.
   */
  export type BeanBagDimension =
    | "diameter"
    | "height"
    | "bolsterHeight"
    | "bolsterDepth"
    | HandleDimension;

  /** Every measurement of all kinds, plus `mass` in kilograms. */
  export type Dimension =
    | ZabutonDimension
    | PoufDimension
    | BeanBagDimension
    | "mass";

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    FLOOR_CUSHION_UNITS;

  /** The cover, and the carry handle that a zabuton has not. */
  export type Colored = "cover" | "handle";

  /** Proportions of a cushion and the places where it is taken. */
  export interface IBuild {
    /** Straight length of a pouf's or a bean bag's carry handle, a share of its span. */
    handleFree: number;

    /** Where fingers pinch the side of a zabuton, a share of its width from the middle. */
    pinch: number;

    /** Height of a bean bag's `backBolster` over the seat, a share of the bolster's height. */
    back: number;
  }

  /** The proportions of a cushion whose author states none; the sizes are estimates. */
  export const BUILD: Readonly<IBuild> = FLOOR_CUSHION_BUILD;

  /** What every kind states. */
  export interface ICommonParams {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Mass in kilograms. */
    mass: number;

    /** Scene object ID, defaulting to `floorCushion`. */
    id?: string;

    /**
     * How deep an indenter sank into the seat at each load. Without it the
     * cushion is rigid. A bean bag's bolster and the carry handles stay rigid.
     */
    squeeze?: IAutoMovieModelYieldSqueeze;

    /** What differs from {@link BUILD}. */
    build?: Readonly<Partial<IBuild>>;

    /** What differs from the kind's {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Measurements of a zabuton. */
  export interface IZabutonParams
    extends ICommonParams, Record<ZabutonDimension, number> {
    /** Selects the zabuton. */
    kind: "zabuton";
  }

  /** Measurements of a pouf. */
  export interface IPoufParams
    extends ICommonParams, Record<PoufDimension, number> {
    /** Selects the pouf. */
    kind: "pouf";
  }

  /** Measurements of a bean bag. */
  export interface IBeanBagParams
    extends ICommonParams, Record<BeanBagDimension, number> {
    /** Selects the bean bag. */
    kind: "beanBag";

    /**
     * The settled bag's outline from the floor, `up` 0, to its flat top, `up` 1;
     * `SLUMP` when absent. A bag with little filling spreads lower down.
     */
    slump?: readonly ISlump[];

    /**
     * The same outline under a sitter, one entry for each of `slump` in its order, still
     * in shares of the unladen height and radius. The channel `load` from 0 to 1 then
     * lets the bag, its seat and the bolster down to it. Its last `up` is at most 1.
     * The bag keeps its outline when absent.
     */
    laden?: readonly ISlump[];
  }

  /** One height of a settled bag. */
  export interface ISlump {
    /** Share of the seat height, greater than the one before. */
    up: number;

    /** Share of the largest radius. */
    out: number;
  }

  /** The stock outline of a well filled bag. It is an estimate that an author can state over. */
  export const SLUMP: readonly ISlump[] = BEAN_BAG_SLUMP;

  /** The stationary cover and movable crown meet at the handle seam. */
  export interface IProfile {
    readonly below: readonly [ISlump, ...ISlump[]];
    readonly seam: ISlump;
    readonly above: readonly [ISlump, ...ISlump[]];
  }

  /** The reference cover split at the handle seam. */
  export const PROFILE: IProfile = BEAN_BAG_PROFILE;

  /** Source location, required kind and the measurements of that kind. */
  export type IParams = IZabutonParams | IPoufParams | IBeanBagParams;

  /**
   * The floor cushion kinds:
   *
   * - `zabuton`: a flat square floor cushion.
   * - `pouf`: a round stuffed pouf.
   * - `beanBag`: a slumped bean bag with a back bolster.
   */
  export type Kind = "zabuton" | "pouf" | "beanBag";

  /** The authored colors of each kind. */
  export const COLORS: Readonly<
    Record<Kind, Readonly<Record<Colored, string>>>
  > = FLOOR_CUSHION_COLORS;

  /** Lists the kind values accepted by `create`. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    zabuton: true,
    pouf: true,
    beanBag: true,
  });

  /** No kind has a sourced sampling range. */
  export const BANDS: Readonly<{
    zabuton: Readonly<Partial<Record<ZabutonDimension, IAutoMovieModelBand>>>;
    pouf: Readonly<Partial<Record<PoufDimension, IAutoMovieModelBand>>>;
    beanBag: Readonly<Partial<Record<BeanBagDimension, IAutoMovieModelBand>>>;
  }> = { zabuton: {}, pouf: {}, beanBag: {} };

  /**
   * One layout for each kind for display and for callers without a measured
   * product. Its sizes are estimates that an author can state over. Pass it, or
   * your own, to {@link create}.
   */
  export const REFERENCE: Readonly<{
    zabuton: Readonly<Record<ZabutonDimension | "mass", number>>;
    pouf: Readonly<Record<PoufDimension | "mass", number>>;
    beanBag: Readonly<Record<BeanBagDimension | "mass", number>>;
  }> = FLOOR_CUSHION_REFERENCE;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** What a floor cushion part is made to: any size over that of its kind in {@link REFERENCE}. */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<
          Exclude<Dimension, "mass" | "seam">,
          IAutoMovieModelDeclaration.IBind<number, string>
        >
      >
    > {
    /** Default `zabuton`. */
    readonly kind?: Kind;

    /** Settled cover split at its handle seam. Default {@link PROFILE}. */
    readonly slump?: IProfile;

    /**
     * How far the crown, the seat and the bolster of a bean bag go down under a sitter, metres.
     * The control `bolsterSink` then runs from 0 to it. Absent, the bag keeps its height.
     */
    readonly sink?: IAutoMovieModelDeclaration.IBind<number, string>;

    /** Its mass, kilograms. */
    readonly mass?: number;

    /**
     * How deep an indenter sank into the seat at each load. Without it the
     * cushion is rigid. A bean bag's bolster and the carry handles stay rigid.
     */
    readonly squeeze?: IAutoMovieModelYieldSqueeze;

    /** What differs from {@link BUILD}. */
    readonly build?: Readonly<Partial<Omit<IBuild, "back">>>;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a floor cushion as a part whose controls, ports and sites carry the names of
   * {@link Affordance}. Its `base` port is on the floor under its middle.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareFloorCushionPart(params);
  }
}

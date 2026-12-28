import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { IDeclareWallPartParams } from "../../../internal/architecture-parts/IDeclareWallPartParams";
import { declareWallPart } from "../../../internal/architecture-parts/declareWallPart";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { WALL_FORMS } from "../../../internal/mounted-fixtures/WALL_FORMS";
import { WALL_MASONRY_MODULE } from "../../../internal/mounted-fixtures/WALL_MASONRY_MODULE";
import { WALL_UNITS } from "../../../internal/mounted-fixtures/WALL_UNITS";
import { createWallArchetype } from "../../../internal/mounted-fixtures/createWallArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/**
 * Declares a piece of wall, high enough to lean on or low enough to sit on or climb
 * over.
 */
export namespace AutoMovieArchetypeWall {
  /**
   * A piece of wall: a full-height wall to lean on, or a low wall to sit on,
   * vault or mantle.
   *
   * The wall stands in the `XY` plane on the floor, centred on the origin, its
   * front face toward `+Z`. `face` is that front face, leaned or pushed on; `top`
   * is the front edge of its top, a ledge a body climbs or hangs from; a low
   * wall's top is also a `seat` facing `+Z`.
   *
   * Choose `detail: "high"` for a reveal below the coping. A coursed wall keeps its
   * individual blocks in both detail modes.
   *
   * A wall with a `breach` and a `fractureEnergy` breaks there
   * (the prepared reader returns the split): it is laid in masonry courses, each block of
   * the breach its own fragment set, and the rest of each course and the whole
   * courses beside the breach stay as the remainder.
   *
   * @param params The kind, the measured dimensions and mass, and an optional
   *   breach with its fracture calibration.
   * @param seed Optional identity of the draw.
   * @returns The slab or half-bond masonry declaration.
   */
  export function create(
    params: AutoMovieArchetypeWall.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWall.Affordance,
    AutoMovieArchetypeWall.Dimension
  > {
    return createWallArchetype(params, seed);
  }

  /**
   * The kinds of wall: `full` rises to a ceiling, `low` ends between seat
   * height and guard height.
   */
  export type Kind = "full" | "low";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    full: true,
    low: true,
  });

  /** What a wall is by its traits. */
  export interface IForm {
    /** What it is called, which is the model's name. */
    readonly name: string;

    /** Whether its top is a `seat` too, to sit or perch on. */
    readonly seat: boolean;
  }

  /** The traits of each kind, for an author who changes one of them. */
  export const FORMS: Readonly<Record<Kind, Readonly<IForm>>> = WALL_FORMS;

  /**
   * The affordance ids:
   *
   * - `face`: the `+Z` face.
   * - `top`: the front edge of the top, facing `+Z`.
   * - `seat`: a low wall's top as a seat facing `+Z`, to sit or perch on, or
   *   that of any wall whose form has one.
   */
  export type Affordance = "face" | "top" | "seat";

  /**
   * The measured dimensions, metres unless stated:
   *
   * - `height`: the top above the floor.
   * - `length`: along `+X`.
   * - `thickness`: along `+Z`.
   * - `mass`: kilograms.
   */
  export type Dimension = "height" | "length" | "thickness" | "mass" | "fractureEnergy";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = WALL_UNITS;

  /** The parameters: a named wall, or one of the author's own traits. */
  export type IParams = IKindParams | IFormedParams;

  /** A named wall. */
  export interface IKindParams extends ISharedParams {
    /** Which wall. */
    kind: Kind;

    /** A named wall has the traits of its kind. */
    form?: never;
  }

  /** A wall of the author's own traits. */
  export interface IFormedParams extends ISharedParams {
    /** Its traits. */
    form: IForm;

    /** Traits stand in place of a kind. */
    kind?: never;
  }

  /**
   * The breach: a rectangle on the wall's face, metres. Every masonry block
   * whose centre lies inside it breaks off, so the hole's edges follow the
   * courses' joints. It may reach past the wall's edges.
   */
  export interface IBreach {
    /** Its centre along `+X` from the wall's centre. */
    centre: number;

    /** Its bottom above the floor. */
    bottom: number;

    /** Its width along `X`. */
    width: number;

    /** Its height. */
    height: number;

    /**
     * The block the wall is laid in, its mortar joint included, metres: a brick's
     * or another stone's. `MODULE` when absent.
     */
    block?: Readonly<{ length: number; height: number }>;
  }

  /** Measured span, height, depth and complete mass, before any impact. */
  interface ISharedParams extends AutoMovieArchetypeDetail.IOptions, Record<
    Exclude<Dimension, "fractureEnergy">,
    number
  > {
    location?: IAutoMovieCompilerLocation;

    /** The wall's color in place of the authored one. */
    colors?: Readonly<Partial<Record<"wall", string>>>;

    /** The model's id, unique in a scene; `wall` when absent. */
    id?: string;

    /**
     * Where a hit breaks the wall. Requires `fractureEnergy`.
     */
    breach?: IBreach;

    /**
     * The scene's finite positive fracture calibration for the breach, joules.
     * Requires `breach`.
     *
     * @exclusiveMinimum 0
     */
    fractureEnergy?: number;
  }

  /**
   * The masonry module a breaking wall is coursed on where its author states no
   * block: an ASTM C90 concrete
   * block, nominally 16 in long and 8 in high, whose faces are 3/8 in short of
   * the module for the mortar joint
   * (https://en.wikipedia.org/wiki/Concrete_masonry_unit). Each block fills
   * its module, joint included, so the wall stays solid; courses run in half
   * bond.
   */
  export const MODULE: Readonly<{ length: number; height: number }> =
    WALL_MASONRY_MODULE;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Reference measurements for each kind, in metres and kilograms. */
  export const REFERENCE = {
    full: { height: 2.5, length: 2.4384, thickness: 0.2, mass: 1250 },
    low: { height: 0.8, length: 2, thickness: 0.3, mass: 600 },
  } as const;

  /** Parameters for declaring a full or low wall as a reusable part. */
  export type IPartParams = IDeclareWallPartParams;

  /**
   * Declare a full-height or low wall (intact or coursed masonry with breach)
   * as a composable part with `face`, `top` and optional `seat` sites. Pass
   * `detail: "high"` on `AutoMovieArchetypePart.use(...)` for a coping reveal
   * or chipped masonry blocks.
   */
  export function part(
    params: IPartParams = {},
  ): IAutoMoviePartAssembly {
    return declareWallPart(params);
  }
}

import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { TENT_BANDS } from "../../internal/outdoor-structures/TENT_BANDS";
import { TENT_BUILD } from "../../internal/outdoor-structures/TENT_BUILD";
import { TENT_COLORS } from "../../internal/outdoor-structures/TENT_COLORS";
import { TENT_UNITS } from "../../internal/outdoor-structures/TENT_UNITS";
import { createTentArchetype } from "../../internal/outdoor-structures/createTentArchetype";
import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";
import { declareTentPart } from "../../internal/nature-parts/declareTentPart";

/** Declares a ridge tent of cloth that a person walks into. */
export namespace AutoMovieArchetypeTent {
  /**
   * A relief family tent: UNHCR's family tent, a hollow ridge tent of cloth with
   * a vestibule at each end and an inner tent, whose doors stand open.
   *
   * A performer walks in through an outer door and an inner one, past the pole in
   * the middle of the cabin. Two flaps shut each outer door. Guy lines run from the
   * eaves to pegs. The mass is the packed tent's. A
   * `specimen` is a tent of the same form in its author's sizes.
   *
   * @param params Source location, kind and any dimension the author fixes.
   * @param seed Draws within each free dimension's band.
   * @returns The tent model declaration.
   */
  export function create(
    params: AutoMovieArchetypeTent.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTent.Affordance,
    AutoMovieArchetypeTent.Dimension
  > {
    return createTentArchetype(params, seed);
  }

  /** The kinds: `reliefFamily`, UNHCR's relief family tent. */
  export type Kind = "reliefFamily";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({ reliefFamily: true });

  /**
   * The affordance ids: outer vestibule doors (`frontDoor`, `backDoor`) and
   * the inner tent's doors (`frontInnerDoor`, `backInnerDoor`).
   *
   * Each outer door has two flaps, such as `frontLeftFlap`: the turn about its seam
   * from open to shut, for a flap without `cloth`. `frontLeftFlapEdge` is the free
   * edge that a hand takes, and `frontLeftFlapSeam` where a limp one is sewn on.
   */
  export type Affordance =
    | "frontDoor"
    | "backDoor"
    | "frontInnerDoor"
    | "backInnerDoor"
    | Flap
    | `${Flap}Edge`
    | `${Flap}Seam`;

  /** The flaps of the outer doors, by the tent's own left and right. */
  export type Flap = `${"front" | "back"}${"Left" | "Right"}Flap`;

  /**
   * The free dimensions, metres unless stated (`mass` in kg).
   *
   * `width`, `ridge`, `centre` and `wall` size the outer tent between its
   * vestibules, `base` its length over both and `endWidth` their far ends. The
   * outer doors are `doorWidth` by `door`. The `cabin` sizes are the inner
   * tent's, `innerWidth` and `innerHeight` its doors', and `canvas` is the
   * thickness of every sheet, an estimated 0.00075 when absent.
   */
  export type Size =
    | "width"
    | "ridge"
    | "centre"
    | "wall"
    | "base"
    | "endWidth"
    | "door"
    | "doorWidth"
    | "cabinWidth"
    | "cabinLength"
    | "cabinCentre"
    | "cabinWall"
    | "innerWidth"
    | "innerHeight"
    | "canvas"
    | "mass";

  /** The roof pitch determines how far the ridge pole must lie below the roof. */
  export type Dimension = Size | "roofRun" | "roofRise" | "roofPitch" | "poleRadius" | "poleDrop";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    TENT_UNITS;

  /**
   * Where a tent's sizes come from: `published` draws them from UNHCR's drawing,
   * `specimen` takes the author's own and requires each.
   */
  export type Source = "published" | "specimen";

  /** What holds a tent up and out. */
  export interface IBuild {
    /** Radius of every pole, metres. */
    pole: number;

    /** Radius of a guy line, metres. */
    line: number;

    /** How far out of the side walls the pegs stand, in heights of the wall. */
    reach: number;

    /** The pegs of the guy lines. */
    peg: IPeg;
  }

  /** A driven peg, metres. */
  export interface IPeg {
    radius: number;

    /** What it shows over the ground, where its line is tied. */
    stands: number;
  }

  /** The build of a tent whose author states none; all of it is an estimate. */
  export const BUILD: Readonly<IBuild> = TENT_BUILD;

  /**
   * The parts that have a color of their own:
   *
   * - `outer`: the cloth of the outer tent, with the flaps of its doors.
   * - `inner`: the cloth of the inner tent.
   * - `groundsheet`, `poles`, `lines`, `pegs`: each its own.
   */
  export type Colored =
    | "outer"
    | "inner"
    | "groundsheet"
    | "poles"
    | "lines"
    | "pegs";

  /** The authored colors of a tent whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = TENT_COLORS;

  /**
   * Source location, kind, source and any free dimension, inside its band where
   * the source is published.
   */
  export interface IParams
    extends
      Partial<Record<Size, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** Which tent. */
    kind: Kind;

    /** Where its sizes come from; `published` when absent. */
    source?: Source;

    /**
     * What was measured of the canvas, its warp upright. With it the flaps of the
     * doors are limp and hang from their seams; without it they turn as one piece.
     */
    cloth?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /** What holds the tent up and out, over {@link BUILD}. */
    build?: Readonly<Partial<IBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** The model's id, unique in a scene; `tent` when absent. */
    id?: string;
  }

  /** The band of each size that UNHCR's drawing states, by kind. */
  export const BANDS: Readonly<
    Record<
      Kind,
      Readonly<Record<Exclude<Size, "canvas">, IAutoMovieModelBand<IAutoMovieModelDeclaration.IExpression<never>>>>
    >
  > = TENT_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** The sizes of a tent that is one part, metres. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Size, "mass">, PartMeasure>>> {
    readonly kind?: Kind;

    /** What holds the tent up and out, over {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;

    /** Kilograms; the middle of its band when absent. */
    readonly massKg?: PartMeasure;

    /** Material of the outer and the inner tent. */
    readonly material?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a tent as one part that stands on its `base`.
   *
   * A size without a figure is the middle of its band. Each flap lies open along the way in at
   * 0 degrees and shuts its half of the outer door at 90. The doors are passages, each with its
   * clear `width` and `height` from the middle of its sill, and `inside` is the cabin's floor.
   * The flaps are rigid; {@link create} makes limp ones of a measured `cloth`. Each has its
   * `Edge` to take and the `Seam` it turns about, facing out of the tent.
   *
   * @param params The kind, the build and the sizes.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareTentPart(params);
  }
}

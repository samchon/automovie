import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareCanoePaddlePart } from "../../../internal/part-templates/water/declareCanoePaddlePart";
import { CANOE_PADDLE_BANDS } from "../../../internal/watercraft-geometry/CANOE_PADDLE_BANDS";
import { CANOE_PADDLE_BUILD } from "../../../internal/watercraft-geometry/CANOE_PADDLE_BUILD";
import { CANOE_PADDLE_COLORS } from "../../../internal/watercraft-geometry/CANOE_PADDLE_COLORS";
import { CANOE_PADDLE_REFERENCE } from "../../../internal/watercraft-geometry/CANOE_PADDLE_REFERENCE";
import { CANOE_PADDLE_UNITS } from "../../../internal/watercraft-geometry/CANOE_PADDLE_UNITS";
import type { IPaddleBlade } from "../../../internal/watercraft-geometry/IPaddleBlade";
import { createCanoePaddleArchetype } from "../../../internal/watercraft-geometry/createCanoePaddleArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a canoe's paddle with one blade and a T grip. */
export namespace AutoMovieArchetypeCanoePaddle {
  /**
   * Build a single-blade wooden canoe paddle with a transverse T-grip.
   *
   * The blade points along local `-X`. `shaftGrip` lies along the shaft,
   * `gripSetback` from the blade. The transverse `grip` is at the `+X` end.
   * `tip` marks the opposite end. The paddle is one rigid piece, and its
   * blade has one thickness up to its edges.
   *
   * @param params Source location, optional scene ID and any size in the units of
   *   {@link UNITS}. An omitted size is the read paddle's or estimated.
   * @param seed Optional seed for the factory; the published figures are single.
   * @returns The model declaration with its authored contacts.
   */
  export function create(
    params: AutoMovieArchetypeCanoePaddle.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCanoePaddle.Affordance,
    AutoMovieArchetypeCanoePaddle.Dimension
  > {
    return createCanoePaddleArchetype(params, seed);
  }

  /**
   * `shaft` is the whole shaft from the blade to the T-grip, for a hand anywhere
   * along it, `shaftGrip` one place on it, `grip` the T-grip, and `tip`
   * the wet end.
   */
  export type Affordance = "shaft" | "shaftGrip" | "grip" | "tip";
  /**
   * The dimensions, metres unless stated:
   *
   * - `length`, `mass`: the paddle's, the mass in kilograms.
   * - `bladeLength`, `bladeWidth`, `bladeThickness`: the blade; `bladeRidge`: its
   *   middle over its edges.
   * - `shaftDiameter`: the shaft; `gripSetback`: from the blade's shoulder to the
   *   middle of the lower hand; `gripLength`: the shaft that hand holds.
   * - `topGripLength`, `topGripDiameter`: the T-grip across the top.
   */
  export type Dimension =
    | "length"
    | "bladeLength"
    | "bladeWidth"
    | "gripSetback"
    | "mass"
    | "shaftDiameter"
    | "gripLength"
    | "topGripLength"
    | "topGripDiameter"
    | "bladeThickness"
    | "bladeRidge";
  /**
   * The parts that have a color of their own:
   *
   * - `shaft`, `blade`: the wood of each.
   * - `grip`: the grip across the top.
   */
  export type Colored =
    | "shaft"
    | "blade"
    | "grip";

  /** The authored colors of a canoe paddle whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> =
    CANOE_PADDLE_COLORS;

  /** Source location, optional scene ID and any of the sizes. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    /** How it is made, over {@link BUILD}. */
    build?: Partial<IBuild>;

    readonly location?: IAutoMovieCompilerLocation;
    /** Scene subject ID. Defaults to `canoePaddle`. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  /** How a canoe paddle is made. */
  export interface IBuild {
    /** The blade's outline. */
    blade: IPaddleBlade;
  }

  /** The making of a canoe paddle whose author states none. */
  export const BUILD: Readonly<IBuild> = CANOE_PADDLE_BUILD;
  /** The estimated size of each part whose maker publishes none. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> =
    CANOE_PADDLE_REFERENCE;
  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    CANOE_PADDLE_UNITS;
  /** The read 56-inch paddle's length, blade and mass. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> =
    CANOE_PADDLE_BANDS;

  /** The sizes that differ from {@link BANDS} and {@link REFERENCE}. */
  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    /** How it is made, over {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;

    /** High-detail forms in the frames of their solids, by `body-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** The paddle of {@link create} as a part, whose port `base` is the middle of its length. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCanoePaddlePart(params);
  }
}

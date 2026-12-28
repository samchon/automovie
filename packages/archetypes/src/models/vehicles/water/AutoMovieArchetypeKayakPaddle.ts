import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareKayakPaddlePart } from "../../../internal/part-templates/water/declareKayakPaddlePart";
import type { IPaddleBlade } from "../../../internal/watercraft-geometry/IPaddleBlade";
import { KAYAK_PADDLE_BANDS } from "../../../internal/watercraft-geometry/KAYAK_PADDLE_BANDS";
import { KAYAK_PADDLE_BUILD } from "../../../internal/watercraft-geometry/KAYAK_PADDLE_BUILD";
import { KAYAK_PADDLE_COLORS } from "../../../internal/watercraft-geometry/KAYAK_PADDLE_COLORS";
import { KAYAK_PADDLE_REFERENCE } from "../../../internal/watercraft-geometry/KAYAK_PADDLE_REFERENCE";
import { KAYAK_PADDLE_UNITS } from "../../../internal/watercraft-geometry/KAYAK_PADDLE_UNITS";
import { createKayakPaddleArchetype } from "../../../internal/watercraft-geometry/createKayakPaddleArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a kayak's paddle with a blade at either end. */
export namespace AutoMovieArchetypeKayakPaddle {
  /**
   * Build a straight kayak paddle of two halves joined at a ferrule.
   *
   * Local `+X` points toward `leftTip`. Both hand grips sit on the shaft, half
   * the `gripSpacing` either side of its origin. `leftTip` and `rightTip` move
   * with the chosen overall length. At rest both blades lie in one plane, and
   * `feather` turns the right half against the left one.
   *
   * @param params Source location, optional scene ID and any size. An omitted
   *   length is drawn from the range the read paddle is sold in, and every other
   *   omitted size is that paddle's or estimated.
   * @param seed Required to draw an omitted length within its band.
   * @returns The model declaration with its authored contacts.
   */
  export function create(
    params: AutoMovieArchetypeKayakPaddle.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeKayakPaddle.Affordance,
    AutoMovieArchetypeKayakPaddle.Dimension
  > {
    return createKayakPaddleArchetype(params, seed);
  }

  /**
   * The affordance ids. The paddle lies along `X`, its shaft's middle at the
   * origin and its left blade toward `+X`:
   *
   * - `leftShaftGrip`, `rightShaftGrip`: each half of the shaft from the ferrule to its
   *   blade, for a hand anywhere along it.
   * - `leftGrip`, `rightGrip`: the hands' places on the shaft, toward `+X` and
   *   `-X` with `gripSpacing` between their middles, each held in a power grip
   *   round the shaft over `gripLength`, its `+Y` up and its `+X` toward the
   *   middle; any turn about it is the same grasp.
   * - `leftTip`, `rightTip`: each blade's outer end at half the paddle's `length`
   *   from the middle, a surface whose `+Y` points away from the shaft along
   *   the paddle, as wide as the blade's `tip`, where the blade enters
   *   the water first.
   * - `feather`: the right half's turn about the shaft, `featherTurn` to either
   *   side, which carries its grip, blade and tip.
   */
  export type Affordance =
    | "leftShaftGrip"
    | "rightShaftGrip"
    | "leftGrip"
    | "rightGrip"
    | "leftTip"
    | "rightTip"
    | "feather";
  /**
   * The dimensions, metres unless stated:
   *
   * - `length`, `mass`: the paddle's, the mass in kilograms.
   * - `bladeLength`, `bladeWidth`, `bladeThickness`: a blade; `bladeRidge`: its
   *   middle over its edges.
   * - `shaftDiameter`, `ferruleLength`: the shaft and the sleeve at its middle;
   *   `featherTurn`: the right half's turn to either side, degrees.
   * - `gripSpacing`, `gripLength`: between the middles of the two hands, and the
   *   shaft each one holds.
   */
  export type Dimension =
    | "length"
    | "bladeLength"
    | "bladeWidth"
    | "gripSpacing"
    | "mass"
    | "shaftDiameter"
    | "gripLength"
    | "bladeThickness"
    | "bladeRidge"
    | "ferruleLength"
    | "featherTurn";
  /**
   * The parts that have a color of their own:
   *
   * - `shaft`, `blade`: both halves' shaft and blades.
   * - `ferrule`: the sleeve in the middle.
   */
  export type Colored =
    | "shaft"
    | "blade"
    | "ferrule";

  /** The authored colors of a kayak paddle whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> =
    KAYAK_PADDLE_COLORS;

  /** Source location, optional scene ID and any of the sizes. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    /** How it is made, over {@link BUILD}. */
    build?: Partial<IBuild>;

    readonly location?: IAutoMovieCompilerLocation;
    /** Scene subject ID. Defaults to `kayakPaddle`. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  /** How a kayak paddle is made. */
  export interface IBuild {
    /** The outline of either blade. */
    blade: IPaddleBlade;

    /** Diameter of the ferrule, of the shaft's. */
    ferrule: number;
  }

  /** The making of a kayak paddle whose author states none. */
  export const BUILD: Readonly<IBuild> = KAYAK_PADDLE_BUILD;
  /** The estimated size of each part whose maker publishes none. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> =
    KAYAK_PADDLE_REFERENCE;
  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    KAYAK_PADDLE_UNITS;
  /** The read paddle's length, which its maker sells in a range, and its blade and mass. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> =
    KAYAK_PADDLE_BANDS;

  /** The sizes that differ from {@link REFERENCE} and the middle of {@link BANDS}. */
  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    /** How it is made, over {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;

    /** High-detail forms in the frames of their solids, by `<body or feather>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * The paddle of {@link create} as a part, whose port `base` is the middle of its left half's
   * sleeve and whose control `feather` turns the right half.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareKayakPaddlePart(params);
  }
}

import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { POTTERY_WHEEL_COLORS } from "../../../internal/handheld-accessories/POTTERY_WHEEL_COLORS";
import { createPotteryWheelArchetype } from "../../../internal/handheld-accessories/createPotteryWheelArchetype";
import { declarePotteryWheelPart } from "../../../internal/household-parts/declarePotteryWheelPart";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a potter's wheel with the clay that is thrown on it. */
export namespace AutoMovieArchetypePotteryWheel {
  /**
   * A potter's wheel: a wheel head turning on a stand, with a form of clay
   * thrown on it whose wall rises as the hands draw it up.
   *
   * The wheel stands on the floor at the origin, its head's axis along `+Y`.
   * `head` is the head's articulation, a crank that turns without limit, so an
   * act spins it. The clay is centred on the head: a lump and a wall of `clay`
   * radius whose top stands `start` above the head and grows taller and thinner
   * by up to `rise` on the `raise` channel as it is drawn up. Clay is round
   * about the head's axis, so every point of its wall at one height is the same
   * contact in the turning head's frame: `outside` is the wall's outer face at
   * its top, facing `+Z`, `inside` its inner face, facing `-Z`, both following
   * the `raise` forming. `mark` is a point of the head's top off the axis: it
   * goes round with the head, so it shows how far the head has turned and
   * carries whatever lies there.
   *
   * @param params Source location, optional scene id and sizes.
   * @returns The wheel declaration and its contacts, metres.
   */
  export function create(
    params: AutoMovieArchetypePotteryWheel.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePotteryWheel.Affordance,
    AutoMovieArchetypePotteryWheel.Dimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createPotteryWheelArchetype(physical),
      detail,
      FITTING_DETAILS.potteryWheel,
    );
  }

  /**
   * The affordance ids. The wheel stands on the floor with its head's axis
   * along `+Y`, the clay centred on the head:
   *
   * - `head`: the wheel head's articulation at the centre of its top, `height`
   *   up, a crank that turns without limit about the vertical, so an act spins
   *   it.
   * - `outside`: the wall's outer face at its top, `clay` out along `+Z`, a
   *   socket the outer hand presses, its `+Y` pointing out along `+Z`. It
   *   follows the `raise` forming channel.
   * - `inside`: the wall's inner face at its top, `wall` inside the outer face
   *   at rest and thinning as the wall grows, a socket the inner fingers press,
   *   its `+Y` pointing in along `-Z`. It follows the `raise` forming channel.
   * - `mark`: a point of the head's top `mark` out along `+Z` at rest, its `+Y`
   *   up and its `+X` away from the axis. It rides `head`.
   *
   * The clay is round about the axis, so the outer and inner faces at one
   * height are the same contacts however far the head has turned.
   */
  export type Affordance = "head" | "outside" | "inside" | "mark";

  /** Every size of the wheel and its clay, as {@link ISize} describes them. */
  export type Dimension = keyof ISize;

  /** What of the wheel has a colour of its own. */
  export type Colored = keyof typeof POTTERY_WHEEL_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = POTTERY_WHEEL_COLORS;

  /** Source location, own sizes, own colours and scene id. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    /** Authoring source location. */
    location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `potteryWheel` when absent. */
    id?: string;

    /** Sizes in place of the layout's. */
    fixed?: Readonly<Partial<ISize>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The wheel's size, metres and kilograms. */
  export interface ISize {
    /** The height of the head's top above the floor, metres. */
    height: number;

    /** The wheel head's diameter, metres. */
    head: number;

    /** The wheel head's thickness, metres. */
    headThickness: number;

    /** The column's diameter, metres. */
    column: number;

    /** The clay wall's outer radius about the head's axis, metres. */
    clay: number;

    /** The thickness of the clay's solid floor under its wall, metres. */
    floor: number;

    /** The clay wall's thickness, metres. */
    wall: number;

    /** The height of the wall's top above the head at rest, metres. */
    start: number;

    /** The farthest the wall rises as it is drawn up, metres. */
    rise: number;

    /** The distance of the site `mark` from the head's axis, metres. */
    mark: number;

    /** The wheel's mass, kilograms. */
    mass: number;
  }

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from the reference pottery wheel, metres. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Mass of the wheel and clay, kilograms. Absent, the reference mass or by its materials. */
    readonly kg?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a potter's wheel standing on the origin along `+Y`.
   *
   * It spins endlessly on `head`, raises the clay wall on `raise`, and exposes `outside`,
   * `inside` and `mark`.
   *
   * @param params What differs from the studio reference sizes.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declarePotteryWheelPart(params);
  }
}

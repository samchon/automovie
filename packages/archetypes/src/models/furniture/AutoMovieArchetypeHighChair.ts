import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareHighChairPart } from "../../internal/part-templates/furniture/declareHighChairPart";
import { HIGH_CHAIR_COLORS } from "../../internal/seat-geometry/HIGH_CHAIR_COLORS";
import { HIGH_CHAIR_REFERENCE } from "../../internal/seat-geometry/HIGH_CHAIR_REFERENCE";
import { HIGH_CHAIR_TRAY_REFERENCE } from "../../internal/seat-geometry/HIGH_CHAIR_TRAY_REFERENCE";
import { HIGH_CHAIR_UNITS } from "../../internal/seat-geometry/HIGH_CHAIR_UNITS";
import { createHighChairArchetype } from "../../internal/seat-geometry/createHighChairArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Constructs a floor-standing high chair with a front-edge seat contact. */
export namespace AutoMovieArchetypeHighChair {
  /**
   * Declares a high chair with a seat, two sides, a back and four splayed legs,
   * and a tray where the author asks for one.
   *
   * The floor is model Y zero and the chair faces `+Z`. The child sits between
   * the sides and, with a tray, behind it.
   *
   * @example
   *   const chair = AutoMovieArchetypeHighChair.create({
   *     location,
   *     tray: true,
   *     mass: 3.6,
   *   });
   *
   * @param params The mass, whether it has a tray and any other size.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeHighChair.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHighChair.Affordance,
    AutoMovieArchetypeHighChair.Dimension
  > {
    return createHighChairArchetype(params, seed);
  }

  /**
   * What touches the high chair:
   *
   * - `seat`: the level place of the child, at the middle of the seat's front
   *   edge.
   * - `top`: the top of a tray, for plates and hands.
   */
  export type Affordance = "seat" | "top";

  /**
   * The high chair's dimensions, metres unless stated:
   *
   * - `width`, `depth`: the feet's footprint on the floor.
   * - `height`: the top of the back.
   * - `seatHeight`, `seatWidth`, `seatDepth`: the seat between the sides.
   * - `leg`: a leg's diameter.
   * - `shell`: the thickness of the seat, the sides and the back.
   * - `sideHeight`: the sides over the seat, on which the tray lies.
   * - `trayWidth`, `trayDepth`, `trayThickness`: the tray.
   * - `trayRoom`: the child's room between the back and the tray.
   * - `mass`: the empty high chair, kilograms.
   */
  export type Dimension =
    | "width"
    | "depth"
    | "height"
    | "seatHeight"
    | "seatWidth"
    | "seatDepth"
    | "leg"
    | "shell"
    | "sideHeight"
    | "trayWidth"
    | "trayDepth"
    | "trayThickness"
    | "trayRoom"
    | "mass";

  /** Uses metres for the chair and seat geometry and kilograms for body mass. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HIGH_CHAIR_UNITS;

  /**
   * What has a color of its own: the `legs`, the `shell` of seat, sides and back,
   * and the `tray`.
   */
  export type Colored = "legs" | "shell" | "tray";

  /** The authored colors of a high chair whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = HIGH_CHAIR_COLORS;

  /**
   * Source location, required mass, optional tray and object ID and any other
   * size. A tray's size without a tray is reported.
   */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** Empty high chair mass, kilograms. */
    mass: number;

    /**
     * Whether a tray lies on the sides before the child.
     *
     * @default false
     */
    tray?: boolean;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Scene object ID, defaulting to `highChair`. */
    id?: string;
  }

  /** The sizes a high chair has until its author states others. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    ...HIGH_CHAIR_REFERENCE,
    mass: 7,
  };

  /** The sizes a tray has until its author states others. */
  export const TRAY_REFERENCE: Readonly<Partial<Record<Dimension, number>>> =
    HIGH_CHAIR_TRAY_REFERENCE;

  /**
   * What a high chair part is made to: any size over those of {@link REFERENCE} and
   * {@link TRAY_REFERENCE}.
   */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Whether a tray lies on the sides before the child. Default `false`. */
    readonly tray?: boolean;

    /** Mass of the empty high chair, kilograms. */
    readonly mass?: number;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a high chair as a part whose sites and ports carry the names of {@link Affordance}.
   * Its `base` port is on the floor under the middle of the seat.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHighChairPart(params);
  }
}

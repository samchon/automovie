import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentWay,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { IDeclareDrawbridgePartParams } from "../../../internal/architecture-parts/IDeclareDrawbridgePartParams";
import { declareDrawbridgePart } from "../../../internal/architecture-parts/declareDrawbridgePart";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { DRAWBRIDGE_BUILD } from "../../../internal/drawbridge/DRAWBRIDGE_BUILD";
import { DRAWBRIDGE_COLORS } from "../../../internal/drawbridge/DRAWBRIDGE_COLORS";
import { DRAWBRIDGE_GROUNDS } from "../../../internal/drawbridge/DRAWBRIDGE_GROUNDS";
import { DRAWBRIDGE_REFERENCE } from "../../../internal/drawbridge/DRAWBRIDGE_REFERENCE";
import { DRAWBRIDGE_UNITS } from "../../../internal/drawbridge/DRAWBRIDGE_UNITS";
import { createDrawbridgeArchetype } from "../../../internal/drawbridge/createDrawbridgeArchetype";
import { declareDrawbridgeWay } from "../../../internal/drawbridge/declareDrawbridgeWay";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a timber drawbridge whose one leaf turns up about its heel. */
export namespace AutoMovieArchetypeDrawbridge {
  /**
   * A bridge of cross planks on three beams, which turns up about a round timber at
   * its heel.
   *
   * The top of the lowered leaf is `y = 0`. The heel lies along `x` at `z = 0`, on
   * the sill of the gate, and the toe at `z = length`, on a ledge of the far side.
   * The raised leaf stands wholly at `z >= 0`, before the gate. The far side's ground
   * keeps a finger's width from the toe, whose lower edge swings out by that much.
   *
   * What raises it, such as chains to a windlass, is the scene's: they are made fast
   * at the leaf's corners.
   *
   * @param params Source location, optional scene ID and any of the sizes.
   * @param seed Seed of the factory; no size is drawn from a range.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeDrawbridge.IParams = {},
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeDrawbridge.Affordance,
    AutoMovieArchetypeDrawbridge.Dimension | "planks"
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createDrawbridgeArchetype(physical, seed),
      detail,
      FITTING_DETAILS.drawbridge,
    );
  }

  /**
   * The way over the leaf from the gate to the far side, for the object that places
   * the bridge. It is as wide as the leaf, and the joint `leaf` opens and closes it.
   *
   * @param props The two places that it joins.
   * @returns The way between them.
   */
  export function way(
    props: AutoMovieArchetypeDrawbridge.IWayProps,
  ): IAutoMovieEnvironmentWay {
    return declareDrawbridgeWay(props);
  }

  /** The top of the lowered leaf, for `grounds` of the object that places the bridge. */
  export const GROUNDS: readonly Affordance[] = DRAWBRIDGE_GROUNDS;

  /** What a way over the bridge joins; its name is `top` when absent. */
  export interface IWayProps
    extends
      Pick<IAutoMovieEnvironmentWay, "from" | "to" | "height" | "direction">,
      Partial<Pick<IAutoMovieEnvironmentWay, "id">> {}

  /**
   * The affordance ids:
   *
   * - `leaf`: the hinge at the heel. 0 is down, and a positive travel raises the toe
   *   by as many degrees, up to `raise`.
   * - `top`: the top of the leaf from heel to toe, a surface frame at its middle with
   *   `+Y` up, the leaf's `width` across and its `length` along `Z` deep.
   * - `heel`: the middle of the leaf's near edge, on the sill. It stays.
   * - `toe`: the middle of the far edge.
   * - `leftCorner`, `rightCorner`: the tops of the planks over the ends of the outer
   *   beams at the toe, on `+X` and `-X`, where the chains are made fast.
   *
   * Everything but `heel` rides `leaf`.
   */
  export type Affordance =
    | "leaf"
    | "top"
    | "heel"
    | "toe"
    | "leftCorner"
    | "rightCorner";

  /**
   * The `length` of the leaf from heel to toe and its `width`, the thickness of a
   * `plank`, the width of a `beam` and its height (`beamDepth`, as much as its width
   * until stated), the gap `build.joint`, the diameter of the `pin` that it turns on, metres, and how far it goes up, degrees, 90 at most (`raise`).
   */
  export type Dimension =
    | "length"
    | "width"
    | "plank"
    | "beam"
    | "beamDepth"
    | "joint"
    | "pin"
    | "raise";

  /** Any size in place of the estimated one, and what the author chooses besides. */
  export interface IParams
    extends Partial<Record<Exclude<Dimension, "joint">, number>>, AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** The scene's model identifier, `drawbridge` when absent. */
    id?: string;

    /** How it is made, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** How a drawbridge is made, metres unless stated. */
  export interface IBuild {
    /**
     * How many planks lie side by side from the heel to the toe.
     *
     * @type uint32
     * @minimum 1
     */
    planks: number;

    /** Gap between planks in metres, from zero up to but excluding one plank pitch. */
    joint: number;

    /** The timber of the gate that the heel lies against, along the leaf its `depth`. */
    sill: { height: number; depth: number };

    /** The ledge under the beams' ends at the far side, along the leaf its `depth`. */
    rest: { height: number; depth: number };
  }

  /**
   * What has a color of its own: the `planks`, the `beams` under them, the `pin`
   * that the leaf turns on, and the `sills`, which are the gate's timber and the far
   * ledge.
   */
  export type Colored = keyof typeof DRAWBRIDGE_COLORS;

  /** The authored colors of a drawbridge whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = DRAWBRIDGE_COLORS;

  /** The build of a drawbridge whose author states none; the sizes are estimates. */
  export const BUILD: Readonly<IBuild> = DRAWBRIDGE_BUILD;

  /** The estimated sizes of a drawbridge whose author states none. */
  export const REFERENCE: Readonly<Record<Exclude<Dimension, "beamDepth" | "joint">, number>> =
    DRAWBRIDGE_REFERENCE;

  /** Units recorded in the model's draw provenance. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    DRAWBRIDGE_UNITS;

  /** Parameters for declaring a timber drawbridge as a reusable part. */
  export type IPartParams = IDeclareDrawbridgePartParams;

  /**
   * Declare a hinged timber drawbridge as a composable part with heel `leaf`
   * hinge, `top`, `heel`, `toe`, `leftCorner` and `rightCorner` sites. Pass
   * `detail: "high"` on `AutoMovieArchetypePart.use(...)` for chamfered timbers and pin.
   */
  export function part(
    params: IPartParams = {},
  ): IAutoMoviePartAssembly {
    return declareDrawbridgePart(params);
  }
}

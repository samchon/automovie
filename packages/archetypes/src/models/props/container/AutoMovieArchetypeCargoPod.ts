import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { CARGO_POD_BUILD } from "../../../internal/container-geometry/CARGO_POD_BUILD";
import { createCargoPodArchetype } from "../../../internal/container-geometry/createCargoPodArchetype";
import type { AutoMovieArchetypeScenicContainer } from "./AutoMovieArchetypeScenicContainer";

/**
 * Constructs a hollow faceted cargo pod with a hatch, a supported cap and a lower
 * mounting socket.
 */
export namespace AutoMovieArchetypeCargoPod {
  /**
   * Build a cargo pod with a bottom centre at the model origin.
   *
   * The cap narrows toward the upward `top` footprint. The bottom `mount`
   * socket faces up at Y zero for mounting above another contact. The front
   * quarter of the shell swings out as a hatch and opens the hold.
   *
   * @param params The sizes and mass of the pod, optional scene ID and build.
   *   The default ID is `scenicContainer`.
   * @param seed Explicit seed for any sourced ranges.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeCargoPod.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCargoPod.Affordance,
    AutoMovieArchetypeCargoPod.Dimension
  > {
    return createCargoPodArchetype(params, seed, false);
  }

  /** Outer width, depth and height, metres, and the whole pod's mass, kilograms. */
  export type Dimension = "depth" | "height" | "mass" | "width";

  /**
   * - `top`: the footprint on the flat cap.
   * - `mount`: the socket at the bottom centre.
   * - `inside`: the floor of the hold.
   * - `grip`: the upright bar near the hatch's free edge, the left one.
   * - `hatch`: the hatch's hinge at its right edge, which swings it out.
   */
  export type Affordance = "mount" | "top" | "inside" | "grip" | "hatch";

  /** How a pod is made; shares are of its outside sizes unless said otherwise. */
  export interface IBuild {
    /** Heights of the tapered base and cap; the shell takes the rest. */
    base: number;
    cap: number;

    /** Width and depth of the base's foot and of the cap's head. */
    baseWidth: number;
    capWidth: number;

    /** The wall's thickness as a share of the distance to the axis. */
    wall: number;

    /** Thickness of the floor plate as a share of the base's height. */
    floor: number;

    /** Thickness of the roof plate as a share of the cap's height. */
    roof: number;

    /** How far the hatch swings out, degrees. */
    opening: number;

    /** The hatch's grip. */
    handle: IHandle;

    /** Color of the base and of the hatch's grip, as `#rrggbb`. */
    baseColor: string;

    /** Color of the shell and its hatch. */
    shellColor: string;

    /** Color of the cap. */
    capColor: string;
  }

  /** The bar a hand opens the hatch by. */
  export interface IHandle {
    /** Its thickness, metres. */
    thickness: number;

    /** Its length as a share of the hatch's height. */
    length: number;

    /**
     * How far its outer face stands ahead of the hatch, metres. A shallow pod
     * holds it closer, so that it stays behind the pod's front ridge.
     */
    standoff: number;

    /** The farthest it stands ahead, as a share of the pod's depth. */
    closest: number;

    /** Its distance from the hatch's free edge, as a share of the facet's width. */
    inset: number;

    /** Distance between its two posts, as a share of its length. */
    posts: number;
  }

  /** The build of a pod whose author states none; it is fictional. */
  export const BUILD: Readonly<IBuild> = CARGO_POD_BUILD;

  /** Outside sizes and mass, all of them needed, optional scene ID and build. */
  export interface IParams extends AutoMovieArchetypeScenicContainer.IBase {
    /** What the pod is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;
  }
}

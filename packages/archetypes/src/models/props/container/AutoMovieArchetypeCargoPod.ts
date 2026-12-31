import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { CARGO_POD_BUILD } from "../../../internal/container-geometry/CARGO_POD_BUILD";
import { CARGO_POD_COLORS } from "../../../internal/container-geometry/CARGO_POD_COLORS";
import type { IScenicContainerInputs } from "../../../internal/container-geometry/IScenicContainerInputs";
import { createCargoPodArchetype } from "../../../internal/container-geometry/createCargoPodArchetype";
import { declareCargoPodPart } from "../../../internal/container-parts/declareCargoPodPart";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import type { IObjectPart } from "../../../internal/object-parts/IObjectPart";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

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
    const { detail, ...physical } = params;
    return dressModel(
      createCargoPodArchetype(physical, seed),
      detail,
      FITTING_DETAILS.cargoPod,
    );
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

  /**
   * What has a color of its own: the `base` with the hatch's grip, the `shell` with
   * its hatch, and the `cap`.
   */
  export type Colored = "base" | "shell" | "cap";

  /** The colors where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = CARGO_POD_COLORS;

  /** Outside sizes and mass, all of them needed, optional scene ID and build. */
  export interface IParams extends IScenicContainerInputs, AutoMovieArchetypeDetail.IOptions {
    /** What the pod is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Reference pod specimen for callers without measured dimensions: 0.5 by 0.4
   * by 0.3 m exterior and 1 kg mass. Pass all four dimensions explicitly to
   * `create`; they remain required inputs, not defaults.
   */
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    width: 0.5,
    height: 0.4,
    depth: 0.3,
    mass: 1,
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, hatch and mass of a pod. Absent sizes are those of {@link REFERENCE}. */
  export interface IPartParams {
    /** Width of the shell along `X`, metres. */
    readonly width?: PartMeasure;

    /** Height with the base and the cap, metres. */
    readonly height?: PartMeasure;

    /** Depth of the shell along `Z`, metres. */
    readonly depth?: PartMeasure;

    /** How far the hatch swings out, degrees; that of {@link BUILD} when absent. */
    readonly opening?: PartMeasure;

    /** What it is made of; plastic when absent. */
    readonly matter?: IObjectPart.Matter;

    /**
     * Mass, kilograms. Absent, the default pod has the mass of {@link REFERENCE} and any
     * other one weighs by its walls.
     */
    readonly kg?: number;
  }

  /**
   * Declare a pod standing on the origin, its hatch toward `+Z`.
   *
   * The control `hatch` swings the front out about its right edge, and `grip` on it goes along.
   * It has `rest`, `inside`, `mouth`, `mount` and `top`. The pod is square in plan: a narrower
   * base and cap stand in the shell where {@link create} leans its facets.
   *
   * @param params What differs from the reference pod.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCargoPodPart(params, REFERENCE);
  }
}

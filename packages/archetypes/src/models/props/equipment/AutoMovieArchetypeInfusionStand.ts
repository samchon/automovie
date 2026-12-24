import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { INFUSION_STAND_COLORS } from "../../../internal/mobility-aid-geometry/INFUSION_STAND_COLORS";
import { createInfusionStandArchetype } from "../../../internal/mobility-aid-geometry/createInfusionStandArchetype";
import { type AutoMovieArchetypeMobilityAid } from "./AutoMovieArchetypeMobilityAid";

/** Declares an infusion stand on castors, with bag hooks. */
export namespace AutoMovieArchetypeInfusionStand {
  /**
   * A mobile infusion stand on castors with a tube grip, a sliding inner tube
   * and bag hooks at its top.
   *
   * @param params Source, model selection and measurements in metres and kilograms.
   * @param seed Stream for open choices and adjustable heights.
   * @returns A model declaration with support and handle sites.
   */
  export function create(
    params: AutoMovieArchetypeInfusionStand.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeInfusionStand.Affordance,
    AutoMovieArchetypeInfusionStand.Dimension
  > {
    return createInfusionStandArchetype(params, seed);
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = AutoMovieArchetypeMobilityAid.Dimension;

  /**
   * The affordance ids. The stand rolls on castors with its tube up `+Y`:
   *
   * - `grip`: the outer tube above the leg hub, a handle one hand holds in a
   *   power grip round the tube's `diameter` to push the stand, the outer
   *   tube's length long. Its frame sits on the axis at the tube's middle, with
   *   `+X` up the tube and `+Y` toward `-Z`; any turn about it is the same
   *   grasp.
   * - `tubeGrip`: the inner tube just under its hooks, taken to raise or lower
   *   it.
   * - `extension`: the inner tube's slide, from the stated `height` up to the
   *   stand's highest and, in reverse, down to its lowest.
   * - `hook`: the top of the inner tube at the stand's `height`, an unrotated
   *   frame with `+Y` up.
   * - `bagHook0` and on: the bend of each wire hook round the top, where an
   *   infusion bag hangs.
   * - `castorSwivel0` and on: each castor's fork turning about its pin, half a
   *   turn each way.
   * - `castorRoll0` and on: each castor's wheel.
   * - `tip`: the floor reference at the model's origin under the hub, a surface
   *   whose `+Y` points down onto the floor.
   */
  export type Affordance =
    | "grip"
    | "tubeGrip"
    | "extension"
    | "hook"
    | `bagHook${number}`
    | `castorSwivel${number}`
    | `castorRoll${number}`
    | "tip";

  /**
   * What has a color of its own: the `metal` of legs, forks, tubes and hooks, and
   * the `castors`.
   */
  export type Colored = "metal" | "castors";

  /** The authored colors of a stand whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = INFUSION_STAND_COLORS;

  /** One maker's stand, or an author's own by `sizes`. */
  export type IParams = IPublishedParams | ISpecimenParams;

  /** The published stand at one height. */
  export interface IPublishedParams {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    sizes?: "published";
    height?: number;
    build?: never;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** A stand of the author's sizes. */
  export interface ISpecimenParams {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    sizes: "specimen";
    height: number;

    /** The outer tube's diameter. */
    diameter: number;

    /** The base over its castors. */
    width: number;

    /** The stand with its base, kilograms. */
    mass: number;

    /** How it is made; what is absent is as in the published stand. */
    build?: Partial<AutoMovieArchetypeMobilityAid.IStand>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }
}

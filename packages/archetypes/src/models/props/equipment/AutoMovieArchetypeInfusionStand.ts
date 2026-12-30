import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareInfusionStandPart } from "../../../internal/hand-prop-parts/declareInfusionStandPart";
import type { IMobilityAidInputs } from "../../../internal/mobility-aid-geometry/IMobilityAidInputs";
import { INFUSION_STAND } from "../../../internal/mobility-aid-geometry/INFUSION_STAND";
import { INFUSION_STAND_BANDS } from "../../../internal/mobility-aid-geometry/INFUSION_STAND_BANDS";
import { INFUSION_STAND_COLORS } from "../../../internal/mobility-aid-geometry/INFUSION_STAND_COLORS";
import { MOBILITY_AID_DRESSES } from "../../../internal/mobility-aid-geometry/MOBILITY_AID_DRESSES";
import { MOBILITY_AID_UNITS } from "../../../internal/mobility-aid-geometry/MOBILITY_AID_UNITS";
import { createInfusionStandArchetype } from "../../../internal/mobility-aid-geometry/createInfusionStandArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares an infusion stand on castors, with bag hooks. */
export namespace AutoMovieArchetypeInfusionStand {
  /**
   * A mobile infusion stand on castors with a tube grip, a sliding inner tube
   * and bag hooks at its top. Use `detail: "high"` to show its tapered legs, the
   * webs of its castors, the lock of the inner tube and the knobs of the hooks.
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
    const { detail, ...own } = params;
    return dressModel(
      createInfusionStandArchetype(own, seed),
      detail,
      MOBILITY_AID_DRESSES.infusionStand,
    );
  }

  /**
   * The stand as a composable part, the published one at the middle of its height range where
   * the author states no other.
   *
   * It stands as {@link create} stands it, with the same places and controls and a tread on
   * each castor. Ports `swivel0` and `axle0` follow the first fork and wheel.
   * The sliding `hook` port carries the crown. Each wire exposes its own
   * `bagHook0`, `bagHook1` and subsequent ports at the matching contact.
   * With zero wires only the crown port remains at the top.
   *
   * The published mass holds at every height, and a stand of other sizes weighs
   * by its matter unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareInfusionStandPart(params);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from the published stand, metres. */
  export interface IPartParams
    extends Readonly<Partial<Record<"height" | "diameter" | "width", PartMeasure>>> {
    /** How it is made; what is absent is as in {@link STAND}. */
    readonly build?: Readonly<Partial<Omit<IStand, "base">>>;

    /** Mass of the whole stand, kilograms. */
    readonly kg?: number;
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = IMobilityAidInputs.Dimension;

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
   * - `castorSwivel0` and on: each castor's fork turning freely about its pin.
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
  export interface IPublishedParams extends AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    sizes?: "published";
    height?: number;
    build?: never;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** A stand of the author's sizes. */
  export interface ISpecimenParams extends AutoMovieArchetypeDetail.IOptions {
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
    build?: Partial<IStand>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The infusion stand's measured construction, the shape of `STAND`. */
  export interface IStand {
    /** The number of base legs. */
    legs: number;

    /** Each castor's diameter, metres. */
    castor: number;

    /** Each base leg's diameter, metres. */
    leg: number;

    /** The outer tube's length, metres. */
    outer: number;

    /** The inner tube's diameter, metres. */
    inner: number;

    /** The stand's height with the inner tube pushed in, metres. */
    lowest: number;

    /** The stand's height with the inner tube drawn out, metres. */
    highest: number;

    /** The weighted base's mass, kilograms. */
    base: number;

    /** The number of wire hooks round the top. */
    hooks: number;

    /** The shape of each castor. */
    wheel: ICastorShape;

    /** The shape of each hook. */
    hook: IHookShape;
  }

  /** A castor's wheel in its fork, metres. */
  export interface ICastorShape {
    /** The wheel's width. */
    width: number;

    /** Room between the wheel and the leg over it, where the fork passes. */
    gap: number;

    /** The diameter of the fork's rods and of the axle, which pass through that room. */
    fork: number;

    /** How far the axle trails behind the fork's pin. */
    trail: number;
  }

  /** A wire hook bent up at its end, metres. */
  export interface IHookShape {
    /** How far out from the tube its end stands. */
    reach: number;

    /** How deep its bend lies under the stand's top. */
    drop: number;

    /** The wire's diameter. */
    wire: number;
  }

  /**
   * The infusion stand's read construction, metres and kilograms: its castors'
   * and base legs' diameters, its outer tube's length, its inner tube's
   * diameter, its regulating range, its four hooks and its weighted base's
   * mass, Provita's I-PRE003 / I-PRE013; its five legs are counted in the
   * catalogue's photographs of the stand (pp. 13 and 16), as its text states no
   * count. The shapes of a castor and a hook are estimates.
   */
  export const STAND: Readonly<IStand> = INFUSION_STAND;

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    MOBILITY_AID_UNITS;

  /** The published stand's dimensions. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> =
    INFUSION_STAND_BANDS;
}

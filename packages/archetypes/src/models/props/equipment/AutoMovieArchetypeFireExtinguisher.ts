import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareFireExtinguisherPart } from "../../../internal/hand-prop-parts/declareFireExtinguisherPart";
import { FIRE_EXTINGUISHER_COLORS } from "../../../internal/handheld-accessories/FIRE_EXTINGUISHER_COLORS";
import { FIRE_EXTINGUISHER_DRESS } from "../../../internal/handheld-accessories/FIRE_EXTINGUISHER_DRESS";
import type { FIRE_EXTINGUISHER_MODELS } from "../../../internal/handheld-accessories/FIRE_EXTINGUISHER_MODELS";
import { createFireExtinguisherArchetype } from "../../../internal/handheld-accessories/createFireExtinguisherArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a stored-pressure fire extinguisher. */
export namespace AutoMovieArchetypeFireExtinguisher {
  /**
   * A stored-pressure fire extinguisher standing on its base.
   *
   * The cylinder stands along `+Y` from the base's centre at the origin. Its
   * valve sits on top: `grip` is the carrying handle on the valve with the
   * lever over it, both in one hand; `lever` is the operating lever, a hinge
   * squeezed down onto the handle to discharge; `pin` is the safety pin between
   * the two, a slider pulled out along `+X` before the lever can move; `ring` is
   * the pin's ring, riding it, where the free hand pulls. `nozzle` is the horn's
   * outlet ahead of the valve, its `+Y` the discharge direction, along `+Z`.
   *
   * The compiled model leaves the lever free to turn while the pin is in, and
   * only their contact stops it: play the pin first.
   *
   * Use `detail: "high"` to show the domed shell on its foot ring, the pressure gauge, the
   * pressed levers and the hollow horn.
   *
   * @param params Source location, the unit or its sizes, and optional scene id.
   * @returns The extinguisher declaration and its contacts, metres.
   */
  export function create(
    params: AutoMovieArchetypeFireExtinguisher.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFireExtinguisher.Affordance,
    AutoMovieArchetypeFireExtinguisher.Dimension
  > {
    const { detail, ...unit } = params;
    return dressModel(
      createFireExtinguisherArchetype(unit),
      detail,
      FIRE_EXTINGUISHER_DRESS,
    );
  }

  /**
   * The extinguisher as a composable part, the 5 lb unit where the author states no other.
   *
   * It stands as {@link create} stands it and has the same places and controls, and its lever
   * stays locked until the pin has left the web. A unit's mass holds for the unit's sizes, and
   * any other extinguisher weighs by its matter unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareFireExtinguisherPart(params);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from the chosen unit, metres. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<UnitDimension, "mass">, PartMeasure>>> {
    /** Colours of the built-in pieces, overriding only the named entries of {@link COLORS}. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Which unit; the 5 lb one when absent. */
    readonly kind?: Exclude<Kind, "specimen">;

    /** Sizes of the head in place of the estimated ones. */
    readonly head?: Readonly<Partial<IHead>>;

    /** Mass of the charged unit, kilograms. */
    readonly kg?: number;
  }

  /**
   * The affordance ids. The cylinder stands along `+Y` with the valve on top,
   * the horn toward `+Z` and the handle and lever reaching back toward `-Z`:
   *
   * - `grip`: the carrying handle behind the valve with the lever above it, a
   *   handle one hand closes on from above in a power grip, the palm on the
   *   lever and the fingers under the carrying handle, round the two together,
   *   its `+Y` up and its `+X` along `-Z`; the grasp exists at one turn only.
   * - `lever`: the operating lever's hinge between the valve's two cheeks, its
   *   `+Y` axis along `-X`, so that a positive turn presses the free end down
   *   until it meets the carrying handle.
   * - `leverTip`: the lever's free end, half the width back from the valve's
   *   middle, an unrotated surface the fingers press, riding `lever`.
   * - `pin`: the safety pin under the lever, a slider pulled out along `+X` by up
   *   to `pinPull` before the lever can move.
   * - `ring`: the pin's ring on its `+X` end, a handle the free hand pulls in a
   *   precision grip across the whole ring, riding `pin`.
   * - `nozzle`: the horn's outlet half the width ahead of the valve's middle, a
   *   socket whose `+Y` is the discharge direction along `+Z`.
   */
  export type Affordance =
    | "grip"
    | "lever"
    | "leverTip"
    | "pin"
    | "ring"
    | "nozzle";

  /**
   * The units: one maker's dry-chemical extinguishers by the pounds of agent
   * they hold, 2.5 to 30, or `specimen`, whose sizes the author states.
   */
  export type Kind = keyof typeof FIRE_EXTINGUISHER_MODELS | "specimen";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    lb2_5: true,
    lb5: true,
    lb10: true,
    lb10Short: true,
    lb20: true,
    lb30: true,
    specimen: true,
  });

  /**
   * The height from the base to the valve's top, the width from the lever's end
   * to the horn's, the cylinder's diameter, in metres, and the mass in kg.
   */
  export type UnitDimension = "height" | "width" | "diameter" | "mass";

  /** The head's dimensions, as `IHead` explains them. */
  export type HeadDimension = keyof IHead;

  /** Every dimension. */
  export type Dimension = UnitDimension | HeadDimension;

  /** The sizes of the head on the cylinder, metres. */
  export interface IHead {
    /** The head's height over the cylinder's shoulder. */
    headHeight: number;

    /** The valve's width across. */
    valveWidth: number;

    /** The valve's height. */
    valveHeight: number;

    /** The valve's depth toward the horn. */
    valveDepth: number;

    /** The width of the carrying handle and of the lever. */
    barWidth: number;

    /** The carrying handle's thickness. */
    handleThickness: number;

    /** The lever's thickness. */
    leverThickness: number;

    /** The space between the carrying handle and the lever at rest. */
    leverGap: number;

    /** The thickness of each cheek beside the lever. */
    cheekWidth: number;

    /** The cheeks' depth. */
    cheekDepth: number;

    /** The width of the web under the lever. */
    webWidth: number;

    /** The web's depth. */
    webDepth: number;

    /** The safety pin's diameter. */
    pinDiameter: number;

    /** The safety pin behind the valve's middle. */
    pinSetback: number;

    /** The safety pin's end from the middle, to either side. */
    pinReach: number;

    /** How far the safety pin is pulled out. */
    pinPull: number;

    /** The pin's ring, across the middle of its wire. */
    ringDiameter: number;

    /** The thickness of the ring's wire. */
    ringWire: number;

    /** The horn's diameter. */
    hornDiameter: number;

    /** The horn's axis over the cylinder's shoulder. */
    hornHeight: number;

    /** The pressing point in from the lever's free end. */
    tipInset: number;
  }

  /** What of an extinguisher has a colour of its own. */
  export type Colored = keyof typeof FIRE_EXTINGUISHER_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = FIRE_EXTINGUISHER_COLORS;

  /**
   * Source location, unit and scene id, and the four sizes of a `specimen`
   * unit, which every other kind fixes and reports.
   */
  export interface IParams
    extends
      Partial<Record<UnitDimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Authoring source location. */
    location?: IAutoMovieCompilerLocation;

    /** Which unit; the 5 lb one when absent. */
    kind?: Kind;

    /** Sizes of any unit's head in place of the estimated ones. */
    head?: Readonly<Partial<IHead>>;

    /** The model's id, unique in a scene; `extinguisher` when absent. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    kind: kindsOf<Exclude<Kind, "specimen">>({
      lb2_5: true,
      lb5: true,
      lb10: true,
      lb10Short: true,
      lb20: true,
      lb30: true,
    }),
  } as const;
}

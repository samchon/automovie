import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartMount,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { QUADRUPED_EQUIPMENT_COLORS } from "../../internal/templates/fauna/quadruped-equipment/QUADRUPED_EQUIPMENT_COLORS";
import type { PartMeasure } from "../../internal/templates/fauna/animal-parts/PartMeasure";
import { attachQuadrupedEquipment } from "../../internal/templates/fauna/animal-parts/attachQuadrupedEquipment";
import { declareQuadrupedEquipmentPart } from "../../internal/templates/fauna/animal-parts/declareQuadrupedEquipmentPart";

/**
 * A yoke and a pack frame on a quadruped, every dimension authored in metres.
 *
 * The model faces `+Z` with its left on `+X`. The yoke is a crossbeam ahead of
 * the neck root with a U hook, `hitch`; the pack frame is two side pads on
 * rails joined by over-back crossbars, with a U hook on each side, `leftLoad`
 * and `rightLoad`. Bearing rails touch the neck or the flanks and carry each
 * frame, which otherwise keeps its authored clearance from the body and from a
 * camel's humps.
 *
 * The assemblies claim no maker specification, measured fit, padding, pressure
 * distribution or load rating, and the caller supplies the body-plus-equipment
 * mass.
 */
export namespace AutoMovieArchetypeQuadrupedEquipment {
  /**
   * The affordance ids the equipment adds to a quadruped:
   *
   * - `lead`: the middle of the lead rope's held run, where a handler's hand
   *   holds it; `AutoMovieArchetypeQuadrupedLead` fits the collar and lead that
   *   carry it.
   * - `leadRing`: where that lead is fast to the collar.
   * - `leftLoad`, `rightLoad`: under a pack saddle, the middle of each side's pad
   *   on `+X` and `-X`, facing out, where a side load rests.
   * - `hitch`: on a yoke, the inner bearing surface of the U hook ahead of the
   *   crossbeam's middle, an upright frame (`+Y` up), where a cart's pole is
   *   held and its `coupling` is drawn from. It rides the neck with the yoke.
   */
  export type Affordance = "lead" | "leadRing" | "leftLoad" | "rightLoad" | "hitch";

  /** An open-up U hook made from three real circular bars, all lengths metres. */
  export interface IHook {
    /**
     * Circular bar radius, positive finite metres.
     *
     * @exclusiveMinimum 0
     */
    radius: number;

    /** Clear fore-aft opening between the two upright bars, metres. */
    opening: number;

    /**
     * Vertical clear depth from the inner bearing surface to the open ends,
     * metres.
     */
    depth: number;
  }

  /** Optional assemblies, with every dimension explicitly authored. */
  export interface IParams {
    /** Crossbeam in front of the neck root, with a connected hitch hook. */
    yoke?: IYoke;

    /**
     * Two side pads, longitudinal rails and over-back crossbars, with two load
     * hooks.
     */
    pack?: IPack;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * The parts that have a color of their own: the wood of the beam, the pads and
   * their rails, and the hooks.
   */
  export type Colored = "frame" | "hook";

  /** The authored colors of equipment whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = QUADRUPED_EQUIPMENT_COLORS;

  /**
   * A yoke's authored dimensions, metres: a lateral crossbeam at a distance
   * along the neck axis, kept a clearance off neck and trunk, with its hitch
   * hook.
   */
  export interface IYoke {
    /**
     * The beam's whole length across the neck, metres; it must span the neck,
     * the beam's radius and the clearance.
     */
    width: number;

    /** Circular crossbeam radius, metres. */
    radius: number;

    /**
     * Distance along the neck axis from its root, metres, inside the neck's
     * positive span.
     */
    neckAt: number;

    /**
     * Free beam/hitch separation from neck and trunk, metres, zero allowed; the
     * separate visible bearing rail touches the neck.
     */
    clearance: number;

    /** Authored hitch geometry; its radius cannot exceed the beam's. */
    hook: IHook;
  }

  /**
   * A pack frame's authored dimensions, metres: two side pads on rails, kept a
   * clearance off the body, with one shared load hook shape.
   */
  export interface IPack {
    /**
     * The pads' and rails' length fore and aft, metres; the crossbars must fit
     * the trunk behind where the neck joins it.
     */
    length: number;

    /**
     * Each side pad's vertical width, metres; must fit the barrel and stay
     * above ground.
     */
    width: number;

    /** Each side pad's lateral thickness, metres. */
    thickness: number;

    /** Supporting rail radius, metres; its diameter must fit the pad thickness. */
    railRadius: number;

    /**
     * Free pad/frame separation from the body, metres, zero allowed; separate
     * visible bearing rails touch its upper flanks.
     */
    clearance: number;

    /**
     * Both load hooks share these explicit dimensions; each fits within the
     * pad's length.
     */
    hook: IHook;
  }

  /** Parameters for the pure declarative quadruped yoke and pack equipment part template. */
  export interface IPartParams {
    readonly yoke?: {
      readonly width: PartMeasure;
      readonly radius: PartMeasure;
      readonly hookOpening?: PartMeasure;
      readonly massKg?: PartMeasure;
    };
    readonly pack?: {
      readonly length: PartMeasure;
      readonly width: PartMeasure;
      readonly thickness: PartMeasure;
      readonly halfSpan: PartMeasure;
      readonly massKg?: PartMeasure;
    };
    readonly material?: string;
  }

  /** Options for mounting quadruped equipment onto a separately declared carrier with clearance settling. */
  export interface IAttachOptions extends IPartParams {
    readonly site?: string;
    readonly frame?: IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
    readonly clearParts?: readonly string[];
    readonly toward?: readonly [number, number, number];
    readonly gap?: number;
    readonly location?: IAutoMovieCompilerLocation;
  }

  /** Declare a pure composable quadruped yoke or pack-frame equipment assembly. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareQuadrupedEquipmentPart(params);
  }

  /** Mount quadruped yoke or pack-frame equipment onto a wearer through `AutoMovieArchetypePart.attach`. */
  export function attach(
    wearer: IAutoMoviePartMount["wearer"],
    options?: IAttachOptions,
  ): IAutoMoviePartUse {
    return attachQuadrupedEquipment(wearer, options);
  }
}

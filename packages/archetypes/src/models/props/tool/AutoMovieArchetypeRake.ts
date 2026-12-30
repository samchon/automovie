import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { GROUND_TOOL_DRESSES } from "../../../internal/hand-tool-geometry/GROUND_TOOL_DRESSES";
import { RAKE_COLORS } from "../../../internal/hand-tool-geometry/RAKE_COLORS";
import { RAKE_FORMS } from "../../../internal/hand-tool-geometry/RAKE_FORMS";
import { RAKE_UNITS } from "../../../internal/hand-tool-geometry/RAKE_UNITS";
import { createRakeArchetype } from "../../../internal/hand-tool-geometry/createRakeArchetype";
import { detailRake } from "../../../internal/hand-tool-geometry/detailRake";
import { declareRakePart } from "../../../internal/tool-parts/declareRakePart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a garden rake or a hoe. */
export namespace AutoMovieArchetypeRake {
  /**
   * A garden rake or a hoe: a crosswise head on a long handle, pulled along the
   * ground in two hands. It stands on the origin on its parted tines (a hoe on
   * the edge of a blade that falls from its raised head) with the handle up `+Y`
   * and the tines toward `+Z`; `face` is the line of the tine tips facing `+Z`,
   * and `grip` the handle the two hands hold.
   *
   * @param params Scene identity, the kind or the parts, and the sizes.
   * @param seed Draws free dimensions within their bands.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypeRake.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRake.Affordance,
    AutoMovieArchetypeRake.Dimension
  > {
    const model = createRakeArchetype(params, seed);
    if (detail !== "high") return model;
    const { drawings, group } = detailRake(params);
    const dressed = dressModel(model, detail, GROUND_TOOL_DRESSES.rake, () => drawings);
    return group === undefined
      ? dressed
      : { ...dressed, groups: [...(dressed.groups ?? []), group] };
  }

  /**
   * The kinds:
   *
   * - `rake`: a garden rake with tines.
   * - `hoe`: a hoe with a blade.
   */
  export type Kind = "rake" | "hoe";

  /** Both kinds. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    rake: true,
    hoe: true,
  });

  /** The parts of each kind. */
  export const FORMS: Readonly<Record<Kind, IForm>> = RAKE_FORMS;

  /** What makes such a tool what it is. */
  export interface IForm {
    /** What the tool is called. */
    name: string;

    /**
     * What works the ground: level `tines` before the head bar, or a `blade`,
     * `bladeHeight` high, that falls from the head to its edge.
     */
    head: "tines" | "blade";
  }

  /**
   * The affordance ids. The tool stands on its tines or blade with the handle
   * up `+Y` and the tines toward `+Z`:
   *
   * - `face`: the line of the tine tips (a hoe's blade edge), its `reach` before
   *   the head, the working face pulled through the ground. Its `+Y` points out
   *   along `+Z`, its `+X` up, and it is the head's `width` across.
   * - `grip`: the handle above the head, a bar both hands hold in a two-hand
   *   grip round its `handleDiameter`. Its frame sits on the axis at the
   *   handle's middle, with `+X` up the handle and `+Y` toward `-Z`; any turn
   *   about it is the same grasp.
   */
  export type Affordance = "face" | "grip";

  /**
   * The overall length, the head's width, the head bar's height and depth, how
   * far the tines or the blade stand before it, their thickness, how high a
   * hoe's blade stands, the handle's thickness and the mass.
   */
  export type Dimension =
    | "length"
    | "width"
    | "headSize"
    | "reach"
    | "thickness"
    | "bladeHeight"
    | "handleDiameter"
    | "mass";

  /**
   * The parts that have a color of their own:
   *
   * - `head`: the head bar with its tines or its blade.
   * - `handle`: the handle.
   */
  export type Colored = "head" | "handle";

  /** The authored colors of a rake or a hoe whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = RAKE_COLORS;

  /** A crosswise tool by its name or by its own parts. */
  export type IParams = INamedParams | IFormedParams;

  /** A rake or a hoe. A size of a part it lacks is reported. */
  export interface INamedParams extends ISharedParams {
    /** A rake or a hoe. */
    kind: Kind;

    /** Never present: the kind says which parts the tool has. */
    form?: never;
  }

  /**
   * A tool by its own parts, such as a squeegee, a snow pusher or a croupier's
   * rake. Its author states every size its parts need, and one left out is
   * reported.
   */
  export interface IFormedParams extends ISharedParams {
    /** Never present: the parts are stated instead. */
    kind?: never;

    /** The parts the tool has. */
    form: IForm;
  }

  /** What both take. The defaults named below are those of a rake and a hoe. */
  interface ISharedParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Record<"length" | "width" | "mass", number> {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** Scene subject id. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /**
     * Tines of a head that has them, side by side; 14 when absent.
     *
     * @type uint32
     * @minimum 2
     */
    tines?: number;

    /**
     * The gap between two tines, in widths of a tine; 3 when absent.
     *
     * @exclusiveMinimum 0
     */
    tineGap?: number;

    /** Height and depth of the head bar, metres; 0.03 when absent. */
    headSize?: number;

    /** The tines' or the blade's reach before the head, metres; 0.08 when absent. */
    reach?: number;

    /**
     * Thickness of the tines or the blade, metres; 0.01 on a rake and 0.003 on a
     * hoe when absent.
     */
    thickness?: number;

    /** Height of a hoe's blade from its edge to the head's top, metres; 0.1 when absent. */
    bladeHeight?: number;

    /** Thickness of the round handle, metres; 0.028 when absent. */
    handleDiameter?: number;
  }

  /** Units of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    RAKE_UNITS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Reference measurements for each kind, in metres and kilograms. */
  export const REFERENCE = {
    rake: { length: 1.6, width: 0.5, mass: 1.1 },
    hoe: { length: 1.4, width: 0.16, mass: 1 },
  } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /**
   * Kind, sizes, handle and mass of a rake or a hoe. Absent sizes are those of
   * {@link REFERENCE} or estimates, and only a hoe reads `bladeHeight`.
   */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** The kind; a rake when absent. */
    readonly kind?: Kind;
    /** Number of tines, at least two. */
    readonly tines?: number;
    /** Clear gap between tines in tine widths. */
    readonly tineGap?: number;

    /**
     * A handle in place of its own. Its port `base` meets the top of the head with `+Y` up
     * the handle, and it has the site `grip`.
     */
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;

    /**
     * Mass of the whole tool, kilograms. When absent, the reference tool has the mass of
     * {@link REFERENCE} and any other one weighs by its matter.
     */
    readonly kg?: number;
  }

  /**
   * Declare a rake or a hoe standing on its head with the handle up `+Y`.
   *
   * Its port `base` is at the origin. It has the sites `face` and `grip`, as
   * {@link Affordance} describes them.
   *
   * @param params What differs from the reference tool of its kind.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareRakePart(params, REFERENCE);
  }
}

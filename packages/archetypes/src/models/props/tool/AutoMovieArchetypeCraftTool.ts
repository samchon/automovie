import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { CRAFT_TOOL_COLORS } from "../../../internal/hand-tool-geometry/CRAFT_TOOL_COLORS";
import { CRAFT_TOOL_DRESSES } from "../../../internal/hand-tool-geometry/CRAFT_TOOL_DRESSES";
import { CRAFT_TOOL_FORMS } from "../../../internal/hand-tool-geometry/CRAFT_TOOL_FORMS";
import { CRAFT_TOOL_KINDS } from "../../../internal/hand-tool-geometry/CRAFT_TOOL_KINDS";
import { createCraftTool } from "../../../internal/hand-tool-geometry/createCraftTool";
import { declareCraftToolPart } from "../../../internal/tool-parts/declareCraftToolPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/**
 * Declares a slender hand tool that works by its tip, such as a brush, a baton or a
 * needle.
 */
export namespace AutoMovieArchetypeCraftTool {
  /**
   * A slender hand tool worked by its tip: an artist's paintbrush, a
   * conductor's baton, a sewing needle, a knitting needle, a sculptor's loop
   * tool, or another one stated by its parts.
   *
   * The tool runs along `+Z` from its butt at the origin to its tip at its
   * length. `grip` is where the hand holds it, a power grip round a baton's butt
   * or its bulb, a precision grip elsewhere; `tip` is its working point, the end
   * of a brush's hairs, a baton's point, a needle's point, touching over its
   * `tipRadius`, or the far side of a loop tool's wire loop, which lies level;
   * `stitch` is the place just behind a knitting needle's point where a stitch
   * sits, the surface the other needle's tip enters, facing `+Y`; `eye` is where
   * a sewing needle's thread passes.
   *
   * @param params The kind or the parts, the optional scene id and the author's own
   *   sizes.
   * @returns The tool and its contacts in metres.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypeCraftTool.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCraftTool.Affordance,
    AutoMovieArchetypeCraftTool.Dimension
  > {
    const { end } = params.form ?? CRAFT_TOOL_FORMS[params.kind];
    return dressModel(createCraftTool(params), detail, CRAFT_TOOL_DRESSES[end]);
  }

  /**
   * The five tools:
   *
   * - `paintbrush`: an artist's long-handled paintbrush.
   * - `baton`: a conductor's baton.
   * - `needle`: a hand-sewing needle.
   * - `knittingNeedle`: a straight knitting needle.
   * - `loopTool`: a sculptor's tool that shaves clay with a wire loop.
   */
  export type Kind =
    | "paintbrush"
    | "baton"
    | "needle"
    | "knittingNeedle"
    | "loopTool";

  /** Every kind. */
  export const KINDS: readonly Kind[] = CRAFT_TOOL_KINDS;

  /** The parts of each kind, for an author who changes one of them. */
  export const FORMS: Readonly<Record<Kind, IForm>> = CRAFT_TOOL_FORMS;

  /** The parts a craft tool has. */
  export type IForm = IPointedForm | IHeadedForm;

  /** A tool whose shaft narrows to a point, as long as `tipLength`. */
  export interface IPointedForm extends IShaftForm {
    end: "point";

    /** Whether a stitch sits on the shaft just behind the point. */
    stitch: boolean;

    /** Never present: a point has no hairs. */
    density?: never;
  }

  /**
   * A tool with something else at its end:
   *
   * - `hairs`: a tuft in a metal sleeve, `tipLength` and `ferrule` long.
   * - `loop`: a level loop of steel wire of the sizes `loop` and `wire`.
   */
  export interface IHeadedForm extends IShaftForm {
    end: "hairs" | "loop";

    /** Never present: a stitch sits behind a point. */
    stitch?: never;

    /**
     * Density of a tuft as a whole, kilograms per cubic metre; an estimated 575 when absent,
     * as nylon hairs that fill half of its room.
     */
    density?: number;
  }

  /** A knob round the butt. */
  export interface IKnob {
    /** What it is made of. */
    material: "wood" | "cork";

    /** Whether the hand closes round it, as on a baton's bulb, or round the shaft. */
    held: boolean;

    /**
     * How far its two ends stand out on the way from the shaft, 0, to its full
     * width, 1; an estimated 0.5 when absent.
     */
    ends?: number;
  }

  /**
   * The affordance ids. The tool runs along `+Z` from its butt at the origin to
   * its tip at its `length`:
   *
   * - `grip`: the held run from the butt, framed at its middle with `+Y` down and
   *   `+X` along `+Z`: a power grip on a baton or a precision grip on the other
   *   kinds, `grip` long. The hand closes round the shaft's diameter, or a held
   *   knob's.
   * - `tip`: the working point at the tool's end, which touches over a disc of the
   *   `tipRadius`: a brush's hairs, whose `+Y` points out along `+Z`, or a baton's
   *   or a needle's point, an unrotated socket. On a loop tool it is the loop's far
   *   side, unrotated too, with the wire's radius.
   * - `stitch`: `stitch` behind a knitting needle's tip, on the shaft's `+Y`
   *   side, where a stitch sits and the other needle's tip enters, an unrotated
   *   surface as wide as the needle that ends where its point begins. Only a form
   *   with a `stitch` has it.
   * - `eye`: the middle of a sewing needle's eye, an unrotated socket whose
   *   thread passes along `Y`. Only a form with an eye has it.
   */
  export type Affordance = "grip" | "tip" | "stitch" | "eye";

  /**
   * The author's sizes, `mass` in kilograms and the rest in metres:
   *
   * - `length`, `radius`: the tool from butt to tip, and its shaft.
   * - `grip`: the held run from the butt.
   * - `tipLength`, `tipRadius`: a brush's hairs or the run over which a point
   *   narrows, and how thick it ends.
   * - `ferrule`: a brush's metal sleeve.
   * - `knob`, `knobLength`: the radius and length of a baton's bulb or a knitting
   *   needle's stop.
   * - `eye`: the length of a sewing needle's eye.
   * - `stitch`: how far behind a knitting needle's tip a stitch sits.
   * - `loop`, `wire`: the circle a loop tool's wire follows, and the wire, both by
   *   their radius.
   * - `belly`, `bellyHeight`: the radius of a brush's sleeve and of the widest place
   *   of its hairs, and how far that lies above the sleeve.
   * - `flat`, `eyeWidth`: how thick a needle is beside its eye, and the eye across.
   * - `knobChamfer`: how much of a knob's length its rounding takes at either end.
   *
   * The last five follow the others by an estimated share where absent.
   */
  export type Dimension =
    | "length"
    | "radius"
    | "grip"
    | "mass"
    | "tipLength"
    | "tipRadius"
    | "ferrule"
    | "knob"
    | "knobLength"
    | "eye"
    | "stitch"
    | "loop"
    | "wire"
    | "belly"
    | "bellyHeight"
    | "flat"
    | "eyeWidth"
    | "knobChamfer";

  /**
   * The parts that have a color of their own:
   *
   * - `shaft`: the shaft with its point and its eye.
   * - `loop`: a loop tool's wire.
   * - `ferrule`: a brush's sleeve.
   * - `hairs`: a brush's hairs.
   * - `knob`: a wooden knob, painted.
   * - `cork`: a cork knob.
   */
  export type Colored = "shaft" | "loop" | "ferrule" | "hairs" | "knob" | "cork";

  /** What every craft tool has. */
  interface IShaftForm {
    /** What the tool is called. */
    name: string;

    /** What the shaft and its point are made of. */
    material: "steel" | "wood";

    /**
     * What is at the butt: nothing, a flattened `eye` that a thread passes, or a
     * knob of the sizes `knob` and `knobLength`.
     */
    butt: "plain" | "eye" | IKnob;
  }

  /** The authored colors by what the shaft is made of, where the author states none. */
  export const COLORS: Readonly<
    Record<IForm["material"], Readonly<Record<Colored, string>>>
  > = CRAFT_TOOL_COLORS;

  /** A craft tool by its name or by its own parts. */
  export type IParams = INamedParams | IFormedParams;

  /**
   * A tool that has a name. A size left out is the kind's estimated one, and a size
   * of a part the kind lacks is reported. A baton is a plain stick unless `knob`
   * gives it a bulb, as long as the grip where `knobLength` is absent.
   */
  export interface INamedParams extends ISharedParams {
    /** Which tool. */
    kind: Kind;

    /** Never present: the kind says which parts the tool has. */
    form?: never;
  }

  /**
   * A tool by its own parts. Its author states each size the parts need, and one
   * left out is reported.
   */
  export interface IFormedParams extends ISharedParams {
    /** Never present: the parts are stated instead. */
    kind?: never;

    /** The parts the tool has. One of {@link FORMS} may stand, with changes. */
    form: IForm;
  }

  /** A tool's sizes, metres and kilograms. */
  export interface ISize extends Partial<Record<Dimension, number>> {}

  /** What every craft tool takes. */
  interface ISharedParams extends ISize, AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; the kind when absent. */
    id?: string;

    /** What differs from the {@link COLORS} of its material, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /**
     * How far the end of the hairs goes aside at the most, metres. The channel
     * `lean` then bends them from -1 to 1, down at 1. Stiff when absent.
     */
    give?: number;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /**
   * Kind, sizes, handle and mass of a craft tool. A size left out is the kind's estimated
   * one, and a kind reads no size of a part it lacks. A baton is a plain stick unless `knob`
   * gives it a cork bulb.
   */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** The kind; a paintbrush when absent. */
    readonly kind?: Kind;
    /** The working end, shaft and butt, with sizes from the selected kind. */
    readonly form?: IForm;

    /**
     * How far the end of a brush's hairs goes aside at the most, metres. The control `lean`
     * then turns them to either side, down where positive. Stiff when absent.
     */
    readonly give?: PartMeasure;

    /**
     * A handle in place of the shaft and what is at its butt. Its port `base` meets the foot
     * of the working end with `+Y` back to the butt, and it has the site `grip` and, on a
     * needle, `eye`.
     */
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;

    /**
     * Mass of the whole tool, kilograms. When absent, a kind at its own sizes has an estimated
     * mass and any other tool weighs by its matter.
     */
    readonly kg?: number;
  }

  /**
   * Declare a craft tool along `+Z` from its butt to its tip.
   *
   * Its port `base` is at the origin. It has the sites `grip` and `tip` and those of its
   * kind, as {@link Affordance} describes them.
   *
   * @param params What differs from the kind's estimated tool.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCraftToolPart(params);
  }
}

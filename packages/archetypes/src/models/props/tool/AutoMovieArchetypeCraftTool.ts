import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { CRAFT_TOOL_KINDS } from "../../../internal/hand-tool-geometry/CRAFT_TOOL_KINDS";
import { createCraftTool } from "../../../internal/hand-tool-geometry/createCraftTool";

/** Public operations for Auto Movie Archetype Craft Tool. */
export namespace AutoMovieArchetypeCraftTool {
  /**
   * A slender hand tool worked by its tip: an artist's paintbrush, a
   * conductor's baton, a sewing needle, a knitting needle or a sculptor's loop
   * tool.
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
   * @param params The kind, the optional scene id and the author's own sizes.
   * @returns The tool and its contacts in metres.
   */
  export function create(
    params: AutoMovieArchetypeCraftTool.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCraftTool.Affordance,
    AutoMovieArchetypeCraftTool.Dimension
  > {
    return createCraftTool(params);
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

  /**
   * The affordance ids. The tool runs along `+Z` from its butt at the origin to
   * its tip at its `length`:
   *
   * - `grip`: the held run from the butt, framed at its middle with `+Y` down and
   *   `+X` along `+Z`: a power grip on a baton or a precision grip on the others,
   *   `grip` long. The hand closes round the shaft's diameter, or a bulb's.
   * - `tip`: the working point at the tool's end, an unrotated socket that
   *   touches over a disc of the `tipRadius`: a brush's hairs, a baton's point or
   *   a needle's point. On a loop tool it is the loop's far side, with the
   *   wire's radius.
   * - `stitch`: `stitch` behind a knitting needle's tip, on the shaft's `+Y`
   *   side, where a stitch sits and the other needle's tip enters, an unrotated
   *   surface as wide as the needle that ends where its point begins. Only a
   *   knitting needle has it.
   * - `eye`: the middle of a sewing needle's eye, an unrotated socket whose
   *   thread passes along `Y`. Only a sewing needle has it.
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
    | "wire";

  /**
   * Source location, kind, optional scene id and the author's own sizes. A size
   * left out is the kind's authored one, and a size another kind has is reported.
   * A baton is a plain stick unless `knob` gives it a bulb, as long as the grip
   * where `knobLength` is absent.
   */
  export interface IParams extends ISize {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** Which tool. */
    kind: Kind;

    /** The model's id, unique in a scene; the kind when absent. */
    id?: string;

    /**
     * How far the end of a paintbrush's hairs goes aside at the most, metres. The channel
     * `lean` then bends them from -1 to 1, down at 1. Stiff when absent.
     */
    give?: number;
  }

  /** A tool's sizes, metres and kilograms. */
  export interface ISize extends Partial<Record<Dimension, number>> {}
}

import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { RESISTANCE_BAND_UNITS } from "../../internal/strength-equipment/RESISTANCE_BAND_UNITS";
import { createResistanceBand } from "../../internal/strength-equipment/createResistanceBand";

/** An elastic band that a body draws out: a flat loop, or a tube with handles. */
export namespace AutoMovieArchetypeResistanceBand {
  /**
   * Declares one band, unstretched on the floor.
   *
   * A `loop` has its near end at the origin and runs along `+Z`. The joints
   * `swing`, `aim` and `twist` turn the band about the near end and `stretch` draws
   * the far end away, so a near end under the feet or round a post and a far end
   * in the hands follow any pull. A `tube` lies along `X` with its middle at the origin, and each
   * half has these four joints of its own.
   *
   * @param params The band's own measures.
   * @param seed Optional seed recorded with these inputs.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeResistanceBand.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeResistanceBand.Affordance,
    AutoMovieArchetypeResistanceBand.Dimension
  > {
    return createResistanceBand(params, seed);
  }

  /**
   * The kinds of band:
   *
   * - `loop`: one closed flat band, long for the whole body or short for the legs.
   * - `tube`: a round tube with a handle at either end.
   */
  export type Kind = "loop" | "tube";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    loop: true,
    tube: true,
  });

  /**
   * The affordance ids. Of either kind:
   *
   * - `tread`: the top of what the feet hold down: a loop's near end or a tube's
   *   middle.
   *
   * Of a `loop`:
   *
   * - `near`, `far`: the two ends, each closed on by a hand.
   * - `nearLoop`, `farLoop`: with an `opening`, the round room inside each end, for
   *   a leg, a foot or a post.
   * - `swing`: the turn of the band about the vertical through its near end,
   *   degrees, positive counterclockwise from above.
   * - `aim`: the lift of the far end, degrees, positive upward; 90 is upright.
   * - `twist`: the turn of the band about its length, degrees.
   * - `stretch`: how far the far end is drawn out, metres.
   *
   * Of a `tube`:
   *
   * - `leftGrip`, `rightGrip`: the handles, at `+X` and `-X`.
   * - `leftSwing`, `leftAim`, `leftTwist` and `rightSwing`, `rightAim`, `rightTwist`:
   *   the same turns of each half about the middle.
   * - `leftStretch`, `rightStretch`: how far each half is drawn out, metres.
   */
  export type Affordance =
    | "tread"
    | "near" | "far" | "nearLoop" | "farLoop" | "swing" | "aim" | "twist" | "stretch"
    | "leftGrip" | "leftSwing" | "leftAim" | "leftTwist" | "leftStretch"
    | "rightGrip" | "rightSwing" | "rightAim" | "rightTwist" | "rightStretch";

  /** Every dimension of either kind, described at the parameters of each. */
  export type Dimension =
    | "length" | "stretch" | "mass" | "pull"
    | "width" | "thickness" | "opening"
    | "diameter" | "handleLength" | "handleDiameter" | "strap" | "strapDiameter";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = RESISTANCE_BAND_UNITS;

  /** Every size is the author's, so no dimension has a band. */
  export const BANDS = {} as const;

  /** The parameters of either kind. */
  export type IParams = ILoopParams | ITubeParams;

  /** What both kinds state. Lengths are in metres. */
  export interface ICommonParams {
    readonly location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `resistanceBand` when absent. */
    id?: string;

    /** The whole band with its handles, kilograms. */
    mass: number;

    /**
     * Newtons that draw the band to twice its length, as makers state them. The
     * compiled model reports it, and a staging that draws the band states the
     * pull of the hands.
     */
    pull?: number;

    /** Flat sRGB swatch of the elastic; black when absent. */
    color?: string;
  }

  /** A closed flat band. */
  export interface ILoopParams extends ICommonParams {
    /** Discriminator. */
    kind: "loop";

    /** Between the middles of the two ends at rest. */
    length: number;

    /** Greatest length the far end is drawn out beyond rest. */
    stretch: number;

    /** Across the band. */
    width: number;

    /** Through one layer. */
    thickness: number;

    /** Clear distance between the two runs: a leg's thickness, or 0 laid flat. */
    opening: number;
  }

  /** A round tube with two handles. */
  export interface ITubeParams extends ICommonParams {
    /** Discriminator. */
    kind: "tube";

    /** The tube at rest, from end to end without its handles. */
    length: number;

    /** Greatest length each half is drawn out beyond rest. */
    stretch: number;

    /** Outer diameter of the tube. */
    diameter: number;

    /** Length of a handle. */
    handleLength: number;

    /** Diameter of a handle. */
    handleDiameter: number;

    /** From the end of the tube to the handle's axis. */
    strap: number;

    /** Thickness of the two straps a handle hangs on; half the handle's when absent. */
    strapDiameter?: number;
  }
}

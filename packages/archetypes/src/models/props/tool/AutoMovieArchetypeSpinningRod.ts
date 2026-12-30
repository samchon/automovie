import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { GROOMING_TOOL_DRESSES } from "../../../internal/handheld-accessories/GROOMING_TOOL_DRESSES";
import { SPINNING_ROD_COLORS } from "../../../internal/handheld-accessories/SPINNING_ROD_COLORS";
import { SPINNING_ROD_UNITS } from "../../../internal/handheld-accessories/SPINNING_ROD_UNITS";
import { createSpinningRodArchetype } from "../../../internal/handheld-accessories/createSpinningRodArchetype";
import { declareSpinningRodPart } from "../../../internal/tool-parts/declareSpinningRodPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A fishing rod with a spinning reel that takes up its line. */
export namespace AutoMovieArchetypeSpinningRod {
  /**
   * A spinning rod with its reel: the rod standing on its butt along `+Y`, the
   * reel hanging under it toward `-Z` just above the grip, its handle on the
   * left (`-X`) turning about the reel's axis across the rod. The handle drives
   * the rotor round the spool, off which the line runs through the guides to
   * the tip.
   *
   * - `grip`: the rod's grip the rod hand takes.
   * - `tip`: the rod's end the line runs from.
   * - `crank`: the reel's handle articulation, turning in degrees about its
   *   frame's `+Y`, the axis across the rod; the arm and the knob turn with
   *   it.
   * - `crankGrip`: the knob the other hand turns, riding `crank`.
   * - `rotor`: the wire that lays the line on the spool, driven by `crank`.
   *
   * A rod with a stated `bow` bends toward the line as far as its channel `bow`
   * says, metres at the tip, and `tip` goes along.
   *
   * @param params Measured dimensions in metres and mass in kilograms.
   * @param seed Optional draw identity.
   * @returns The model declaration.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypeSpinningRod.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSpinningRod.Affordance,
    AutoMovieArchetypeSpinningRod.Dimension
  > {
    return dressModel(
      createSpinningRodArchetype(params, seed),
      detail,
      GROOMING_TOOL_DRESSES.spinningRod,
    );
  }

  /**
   * The affordance ids. The rod stands on its butt along `+Y` with the reel
   * under it toward `-Z`:
   *
   * - `grip`: the rod's lowest `gripLength` from the butt, a handle the rod hand
   *   holds in a power grip round its `gripDiameter`. Its frame sits on the axis
   *   at the grip's middle, with `+X` up the rod and `+Y` toward `-Z`; any turn
   *   about it is the same grasp.
   * - `tip`: the rod's end at its `length`, an unrotated working surface whose
   *   `+Y` runs out along the rod, where the line leaves.
   * - `crank`: the reel's handle articulation at its hub on the reel's `-X` side,
   *   turning without limit about its `+Y` axis along `-X`, in degrees; the arm
   *   and the knob turn with it.
   * - `crankGrip`: the knob at the arm's end, `crank` below the hub at rest, a
   *   handle `knobLength` long the other hand turns in a precision grip round its
   *   `knobDiameter`, with `+X` along `X` and `+Y` toward `-Z`. It rides `crank`.
   * - `rotor`: the wire round the spool, which follows `crank` about `+Y`
   *   without limit.
   */
  export type Affordance = "grip" | "tip" | "crank" | "crankGrip" | "rotor";

  /**
   * What the author measures of a rod: its `length`, `mass` and `gripDiameter`,
   * the `crank` radius of the handle and `retrieve`, the line the reel takes up
   * per turn of it, which with the spool's girth gives the rotor's turns.
   */
  export type StatedDimension = "length" | "mass" | "retrieve" | "crank" | "gripDiameter";

  /**
   * The build, metres: the grip's length; the blank's diameter at the grip and
   * at the tip; how far the reel's middle hangs from the rod's axis; the spool's
   * diameter and length; how far the knob's end stands out from the reel's
   * middle, and the knob's diameter and length; a guide ring's inner diameter
   * and that of its wire; the line's diameter; the width, height and depth of the reel's gear case
   * and how far its middle stands above the grip; the diameter of the reel's
   * stem, axle and arm, and that of the rotor's wire.
   */
  export type BuildDimension =
    | "gripLength"
    | "blankDiameter"
    | "tipDiameter"
    | "reelDrop"
    | "spool"
    | "spoolLength"
    | "handleReach"
    | "knobDiameter"
    | "knobLength"
    | "guide"
    | "guideWire"
    | "line"
    | "reelWidth"
    | "reelHeight"
    | "reelDepth"
    | "reelRise"
    | "reelRod"
    | "rotorWire";

  /**
   * Every dimension. `maximumLength` is the author's own bound on `length`. The
   * compiler finds `reelTop`, the height of the spool's upper end, and
   * `crankRoom`, the crank whose knob would touch the butt's plane.
   */
  export type Dimension =
    | StatedDimension
    | BuildDimension
    | "maximumLength"
    | "reelTop"
    | "crankRoom";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SPINNING_ROD_UNITS;

  /** What of the rod and its reel has a colour of its own. */
  export type Colored = keyof typeof SPINNING_ROD_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = SPINNING_ROD_COLORS;

  /**
   * The measured dimensions, any of the build in place of the estimated one, and
   * an optional scene id.
   */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Record<StatedDimension, number>,
      Partial<Record<BuildDimension, number>> {
    location?: IAutoMovieCompilerLocation;
    /** The longest rod the place takes, which `length` may not pass; no bound when absent. */
    maximumLength?: number;
    /**
     * How far the tip goes from its place at the greatest bend, metres; the rod is
     * stiff when absent.
     *
     * @exclusiveMinimum 0
     */
    bow?: number;
    /**
     * How many guides the line runs through, the last one at the tip; 6 when absent.
     *
     * @type uint
     * @minimum 2
     */
    guides?: number;
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
    /** A unique scene identifier, defaulting to the family name. */
    id?: string;
  }

  /**
   * Reference specimen measurements in metres and kilograms, for display and
   * for callers without a measured spinning rod.
   */
  export const REFERENCE: Readonly<
    Pick<IParams, StatedDimension | "maximumLength">
  > = {
    length: 2.1,
    maximumLength: 2.4,
    mass: 0.4,
    gripDiameter: 0.025,
    retrieve: 0.75,
    crank: 0.05,
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /**
   * Sizes, gearing, bend, handle and mass of a spinning rod. Absent sizes are those of
   * {@link REFERENCE} or estimates.
   */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<
          "length" | "gripDiameter" | "crank" | Exclude<BuildDimension, "spool">,
          PartMeasure
        >
      >
    > {
    /** Diameter of the spool, metres. With `retrieve` it gives the turns of the rotor. */
    readonly spool?: PartMeasure;

    /** Line that one turn of the crank takes up, metres; that of {@link REFERENCE} when absent. */
    readonly retrieve?: PartMeasure;

    /**
     * Greatest turn of each joint of the blank toward the line, degrees. The blank has a joint
     * at the grip and at each guide but the last. Stiff when absent.
     */
    readonly bow?: PartMeasure;

    /** How many guides the line runs through, the last one at the tip; six when absent. */
    readonly guides?: number;

    /**
     * A handle in place of its own. Its port `base` meets the foot of the blank with `+Y`
     * down to the butt, and it has the site `grip`.
     */
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;

    /**
     * Mass of the whole rod with its reel, kilograms. When absent, the reference rod has the
     * mass of {@link REFERENCE} and any other one weighs by its matter.
     */
    readonly kg?: number;
  }

  /**
   * Declare a spinning rod standing on its butt with its reel toward `-Z`.
   *
   * Its port `base` is at the origin. It has the sites `grip`, `tip` and `crankGrip` and the
   * control `crank`, as {@link Affordance} describes them; `rotor` follows `crank`. Where
   * `bow` is stated, the control `bow` turns the first joint of the blank toward the line, and
   * the others turn as far.
   *
   * @param params What differs from the reference rod.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSpinningRodPart(params, REFERENCE);
  }
}

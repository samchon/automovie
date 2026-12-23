import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { HIGH_JUMP_BAR_SOURCE } from "../../../internal/track-apparatus/HIGH_JUMP_BAR_SOURCE";
import { HIGH_JUMP_BOX_SOURCE } from "../../../internal/track-apparatus/HIGH_JUMP_BOX_SOURCE";
import { HIGH_JUMP_REFERENCE } from "../../../internal/track-apparatus/HIGH_JUMP_REFERENCE";
import { HIGH_JUMP_RULES_SOURCE } from "../../../internal/track-apparatus/HIGH_JUMP_RULES_SOURCE";
import { HIGH_JUMP_UNITS } from "../../../internal/track-apparatus/HIGH_JUMP_UNITS";
import { HIGH_JUMP_WA_SOURCE } from "../../../internal/track-apparatus/HIGH_JUMP_WA_SOURCE";
import { createHighJumpArchetype } from "../../../internal/track-apparatus/createHighJumpArchetype";

/** Constructs the high jump archetype from its recipe. */
export namespace AutoMovieArchetypeHighJump {
  /**
   * The kinds:
   *
   * - `highJump`: a high jump's uprights and crossbar.
   * - `poleVault`: a pole vault's standards, crossbar and planting box.
   */
  export type Kind = "highJump" | "poleVault";

  /**
   * The affordance ids:
   *
   * - `bar`: the crossbar's axis, a bar along `+X` facing up.
   * - `box`: a pole vault's planting box, the socket at the stop board's foot.
   */
  export type Affordance = "bar" | "box";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the crossbar's top above the floor, the height jumped.
   * - `length`: the crossbar's, over both end pieces.
   * - `diameter`: the crossbar's round part.
   * - `endLength`, `endWidth`: an end piece, flat at the bar's middle.
   * - `span`: between the inner sides of a high jump's uprights, or of a pole
   *   vault's pegs.
   * - `above`: the uprights' tops over the bar.
   * - `uprightDiameter`: an upright.
   * - `supportLength`, `supportWidth`, `supportThickness`: a high jump's support,
   *   its length toward the other upright.
   * - `uprightSpan`: between the inner sides of a pole vault's uprights.
   * - `armDiameter`: a pole vault's arm from an upright to its peg.
   * - `pegDiameter`, `pegLength`: a peg, from its backing toward the landing area.
   * - `pegBacking`: how far the backing stands above the peg.
   * - `baseLength`, `baseWidth`, `baseHeight`: a standard's foot along the run-up,
   *   across it and up.
   * - `setback`: a pole vault's bar beyond the zero line.
   * - `plateThickness`: the box's plates.
   * - `boxLength`, `boxFloor`, `boxDepth`: a pole vault box's length at runway
   *   level, its floor's length along its slope and the stop board's foot below
   *   the runway.
   * - `boxWidth`, `boxEnd`, `boxTop`: the box's width at its front, at the stop
   *   board's foot and at the stop board's top edge.
   * - `mass`: the apparatus, kilograms.
   */
  export type Dimension =
    | "height"
    | "length"
    | "diameter"
    | "endLength"
    | "endWidth"
    | "span"
    | "above"
    | "uprightDiameter"
    | "uprightSpan"
    | "supportLength"
    | "supportWidth"
    | "supportThickness"
    | "armDiameter"
    | "pegDiameter"
    | "pegLength"
    | "pegBacking"
    | "baseLength"
    | "baseWidth"
    | "baseHeight"
    | "setback"
    | "plateThickness"
    | "boxLength"
    | "boxFloor"
    | "boxDepth"
    | "boxWidth"
    | "boxEnd"
    | "boxTop"
    | "mass";

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    /** Density relative to the unweighted parts of this model. */
    uprightDensity: number;
    /** Density relative to the unweighted parts of this model. */
    barDensity: number;
    height: number;
    mass: number;
    uprightDiameter: number;
    plateThickness: number;
    /** Which apparatus. */
    kind: Kind;
    /**
     * Whose sizes: the rules' (`rule`, when absent), or the author's own
     * (`specimen`), who then states each size that has a band here.
     */
    sizes?: "rule" | "specimen";
    /**
     * Energy of a touch that knocks the bar off its supports, joules; the bar
     * stays when absent.
     *
     * @exclusiveMinimum 0
     */
    dislodge?: number;

    /** The model's id, unique in a scene; `highJump` when absent. */
    id?: string;
  }

  /**
   * A vertical jump's apparatus: the high jump's two uprights and crossbar, or
   * the pole vault's standards, crossbar and planting box.
   *
   * The jumper approaches along `+Z`. A high jump's uprights stand either side
   * of the origin along `X` with the crossbar across them. A pole vault's box
   * is sunk in the runway ahead of the origin: its stop board's top edge, the
   * zero line, lies on `X` at the origin, the box reaching back `boxLength`
   * along `-Z` at runway level. Its floor slopes down `boxDepth` to the stop
   * board's foot and narrows from `boxWidth` to `boxEnd`, and its two sides lean
   * out to the runway. Its standards stand the drawn setback beyond the zero
   * line, each holding the crossbar's end on a peg at the end of a horizontal
   * arm.
   *
   * The crossbar lies loose on its supports. A touch of `dislodge` joules takes it
   * off as the fragment `barOff`.
   *
   * `bar` is the crossbar's axis, a bar along `+X` facing up: its height is the
   * one a jump reads and its length the bar's. A pole vault also declares
   * `box`, the socket at the stop board's foot where the pole's tip plants,
   * `+Y` up out of the box. The landing area is its own archetype
   * (`AutoMovieArchetypeLandingMat`), placed beyond the bar on `+Z`.
   *
   * @param params The kind, and any dimension the
   *   author fixes; `height` is the bar's.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeHighJump.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHighJump.Affordance,
    AutoMovieArchetypeHighJump.Dimension
  > {
    return createHighJumpArchetype(params, seed);
  }

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = ["highJump", "poleVault"];

  /** What each size is where its author says nothing, by kind. */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = HIGH_JUMP_REFERENCE;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HIGH_JUMP_UNITS;

  /** An end piece of either bar. */
  const END: Readonly<Record<"endLength" | "endWidth", IAutoMovieModelBand>> = {
    endLength: AutoMovieArchetypeBand.metres(0.15, 0.2, HIGH_JUMP_BAR_SOURCE),
    endWidth: AutoMovieArchetypeBand.metres(0.03, 0.035, HIGH_JUMP_BAR_SOURCE),
  };

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = {
    highJump: {
      length: AutoMovieArchetypeBand.metres(3.98, 4.02, HIGH_JUMP_RULES_SOURCE),
      diameter: AutoMovieArchetypeBand.metres(
        0.029,
        0.031,
        HIGH_JUMP_BAR_SOURCE,
      ),
      ...END,
    },
    poleVault: {
      length: AutoMovieArchetypeBand.metres(
        4.48,
        4.52,
        `${HIGH_JUMP_WA_SOURCE}, Technical Rule 26.7: the crossbar 4.50 m +/- 0.02 m long in the pole vault`,
      ),
      diameter: AutoMovieArchetypeBand.metres(
        0.029,
        0.031,
        HIGH_JUMP_BAR_SOURCE,
      ),
      span: AutoMovieArchetypeBand.metres(
        4.28,
        4.37,
        `${HIGH_JUMP_WA_SOURCE}, Technical Rule 28.10: the pegs 4.28 to 4.37 m apart`,
      ),
      ...END,
      setback: AutoMovieArchetypeBand.metres(
        0,
        0.8,
        `${HIGH_JUMP_WA_SOURCE}, Figure (c) TR28: the standards from the zero line to 0.80 m beyond it`,
      ),
      boxLength: AutoMovieArchetypeBand.metres(1.07, 1.09, HIGH_JUMP_BOX_SOURCE),
      boxFloor: AutoMovieArchetypeBand.metres(0.99, 1.01, HIGH_JUMP_BOX_SOURCE),
      boxDepth: AutoMovieArchetypeBand.metres(0.19, 0.21, HIGH_JUMP_BOX_SOURCE),
      boxWidth: AutoMovieArchetypeBand.metres(0.59, 0.61, HIGH_JUMP_BOX_SOURCE),
      boxEnd: AutoMovieArchetypeBand.metres(0.14, 0.16, HIGH_JUMP_BOX_SOURCE),
      boxTop: AutoMovieArchetypeBand.metres(0.398, 0.418, HIGH_JUMP_BOX_SOURCE),
    },
  };
}

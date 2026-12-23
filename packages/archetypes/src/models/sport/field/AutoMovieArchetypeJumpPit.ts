import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { JUMP_PIT_REFERENCE } from "../../../internal/track-apparatus/JUMP_PIT_REFERENCE";
import { JUMP_PIT_RULES_SOURCE } from "../../../internal/track-apparatus/JUMP_PIT_RULES_SOURCE";
import { JUMP_PIT_UNITS } from "../../../internal/track-apparatus/JUMP_PIT_UNITS";
import { createJumpPitArchetype } from "../../../internal/track-apparatus/createJumpPitArchetype";

/** Constructs the jump pit archetype from its recipe. */
export namespace AutoMovieArchetypeJumpPit {
  /**
   * A long or triple jump's take-off board and sand landing area, both flush with
   * the runway.
   *
   * The runway runs along `+Z` toward the pit, the jumper facing `+Z`. The
   * board's far edge, the take-off line, lies on `X` at the origin, the board
   * behind it along `-Z`. The sand begins `gap` beyond the line and runs to
   * `reach` beyond it. `board` is the board's top and `sand` the sand's, each
   * `+Y` up, both at the runway's height 0.
   *
   * @param params The event and any figure the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeJumpPit.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeJumpPit.Affordance,
    AutoMovieArchetypeJumpPit.Dimension
  > {
    return createJumpPitArchetype(params, seed);
  }

  /**
   * The events, and an author's own pit:
   *
   * - `longJump`: the sand begins 1 to 3 m beyond the take-off line.
   * - `tripleJump`: it begins 11 m beyond the line or more, 13 m when the author
   *   gives no `gap`. Two take-off lines are two models.
   * - `specimen`: a pit outside the rules, such as a school's. All its sizes are
   *   then required.
   */
  export type Kind = "longJump" | "tripleJump" | "specimen";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = ["longJump", "tripleJump", "specimen"];

  /** What a size is where its author says nothing, by event. */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = JUMP_PIT_REFERENCE;

  /**
   * The affordance ids:
   *
   * - `board`: the take-off board's top; its far edge along `+Z` is the take-off
   *   line.
   * - `sand`: the landing area's top.
   */
  export type Affordance = "board" | "sand";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `boardLength`: the board across the runway, along `X`.
   * - `boardWidth`: the board along the runway, along `Z`.
   * - `boardDepth`: the board below its top.
   * - `gap`: the take-off line to the sand's near end.
   * - `reach`: the take-off line to the sand's far end.
   * - `width`: the sand across the runway; `sandDepth`: its depth.
   * - `mass`: kilograms, of the full installation.
   */
  export type Dimension =
    | "boardLength"
    | "boardWidth"
    | "boardDepth"
    | "gap"
    | "reach"
    | "width"
    | "sandDepth"
    | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    JUMP_PIT_UNITS;

  /** The parameters: any figure fixed to a value inside its band. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    mass: number;
    reach: number;
    sandDepth: number;
    /** Which event; `longJump` when absent. */
    kind?: Kind;
    /** What a press into the sand measured; the sand is firm when absent. */
    sand?: Omit<IAutoMovieModelYieldSqueeze, "type">;
    /** The model's id, unique in a scene; `jumpPit` when absent. */
    id?: string;
  }

  /** The bands both events share. */
  export const SHARED: Readonly<
    Record<"boardLength" | "boardWidth" | "width", IAutoMovieModelBand>
  > = {
    boardLength: AutoMovieArchetypeBand.metres(1.21, 1.23, JUMP_PIT_RULES_SOURCE),
    boardWidth: AutoMovieArchetypeBand.metres(0.198, 0.202, JUMP_PIT_RULES_SOURCE),
    width: AutoMovieArchetypeBand.metres(2.75, 3, JUMP_PIT_RULES_SOURCE),
  };

  /** The band of each figure a rule measures, by event. */
  export const BANDS: Readonly<
    Record<
      Exclude<Kind, "specimen">,
      Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>
    >
  > = {
    longJump: {
      ...SHARED,
      gap: AutoMovieArchetypeBand.metres(1, 3, JUMP_PIT_RULES_SOURCE),
    },
    tripleJump: SHARED,
  };
}

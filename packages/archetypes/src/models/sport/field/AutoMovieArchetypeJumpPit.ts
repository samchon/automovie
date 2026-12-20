import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { JUMP_PIT_RULES_SOURCE } from "../../../internal/track-apparatus/JUMP_PIT_RULES_SOURCE";
import { createJumpPitArchetype } from "../../../internal/track-apparatus/createJumpPitArchetype";

/** Constructs the jump pit archetype from its recipe. */
export namespace AutoMovieArchetypeJumpPit {
  /**
   * A long jump's take-off board and sand landing area, both flush with the
   * runway.
   *
   * The runway runs along `+Z` toward the pit, the jumper facing `+Z`. The
   * board's far edge, the take-off line, lies on `X` at the origin, the board
   * behind it along `-Z`. The sand begins `gap` beyond the line and runs to
   * `reach` beyond it. `board` is the board's top and `sand` the sand's, each
   * `+Y` up, both at the runway's height 0.
   *
   * @param params Any figure the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.The seed that draws each figure left free inside its band;
   *   absent, the middle of each band.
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

  /** The board's depth below its top, metres: TR29.2's 0.10 m. */
  export const BOARD_DEPTH: number = 0.1;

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
   * - `gap`: the take-off line to the sand's near end.
   * - `reach`: the take-off line to the sand's far end.
   * - `width`: the sand across the runway.
   * - `mass`: kilograms, of the board alone (an estimate; the sand is part of the
   *   ground).
   */
  export type Dimension =
    | "boardLength"
    | "boardWidth"
    | "gap"
    | "reach"
    | "width"
    | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = {
    boardLength: "m",
    boardWidth: "m",
    gap: "m",
    reach: "m",
    width: "m",
    mass: "kg",
  };

  /** The parameters: any figure fixed to a value inside its band. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    mass: number;
    reach: number;
    sandDepth: number;
    /** The model's id, unique in a scene; `jumpPit` when absent. */
    id?: string;
  }

  /** The band of each figure. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> = {
    boardLength: AutoMovieArchetypeBand.metres(
      1.21,
      1.22,
      JUMP_PIT_RULES_SOURCE,
    ),
    boardWidth: AutoMovieArchetypeBand.metres(
      0.198,
      0.202,
      JUMP_PIT_RULES_SOURCE,
    ),
    gap: AutoMovieArchetypeBand.metres(1, 3, JUMP_PIT_RULES_SOURCE),
    width: AutoMovieArchetypeBand.metres(2.75, 3, JUMP_PIT_RULES_SOURCE),
  };
}

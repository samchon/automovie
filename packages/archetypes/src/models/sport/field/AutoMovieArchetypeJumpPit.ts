import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
  IAutoMovieRigMaterial,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareJumpPitPart } from "../../../internal/sport-parts/declareJumpPitPart";
import { JUMP_PIT_BANDS } from "../../../internal/track-apparatus/JUMP_PIT_BANDS";
import { JUMP_PIT_REFERENCE } from "../../../internal/track-apparatus/JUMP_PIT_REFERENCE";
import { JUMP_PIT_UNITS } from "../../../internal/track-apparatus/JUMP_PIT_UNITS";
import { TRACK_DRESSES } from "../../../internal/track-apparatus/TRACK_DRESSES";
import { createJumpPitArchetype } from "../../../internal/track-apparatus/createJumpPitArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** The board and the sand pit of the long jump or the triple jump. */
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
   * Use `detail: "high"` for the take-off board with its indicator strip.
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
    const { detail, ...pit } = params;
    return dressModel(
      createJumpPitArchetype(pit, seed),
      detail,
      TRACK_DRESSES.jumpPit,
    );
  }

  /**
   * The events:
   *
   * - `longJump`: the sand begins 1 to 3 m beyond the take-off line.
   * - `tripleJump`: it begins 11 m beyond the line or more, 13 m when the author
   *   gives no `gap`. Two take-off lines are two models.
   */
  export type Kind = "longJump" | "tripleJump";

  /** What a size is where its author says nothing, by event. */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = {
    longJump: {
      ...JUMP_PIT_REFERENCE.longJump,
      mass: 10,
      reach: 10,
      sandDepth: 0.3,
    },
    tripleJump: {
      ...JUMP_PIT_REFERENCE.tripleJump,
      mass: 10,
      reach: 22,
      sandDepth: 0.3,
    },
  };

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

  /**
   * The parameters: the event, and any figure the author states. A pit without an event
   * is its author's own, such as a school's. The rules do not bound it, and all its
   * sizes are then required.
   */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;

    /** Colors in place of the authored ones, by part, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<"board" | "sand", string>>>;
    mass: number;
    reach: number;
    sandDepth: number;
    /** Which event; the author's own pit when absent. */
    kind?: Kind;
    /** What a press into the sand measured; the sand is firm when absent. */
    sand?: Omit<IAutoMovieModelYieldSqueeze, "type">;
    /** The model's id, unique in a scene; `jumpPit` when absent. */
    id?: string;
  }

  /** The band of each figure a rule measures, by event. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = JUMP_PIT_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      longJump: true,
      tripleJump: true,
    }),
  } as const;

  /** A pit that is one part, each size as {@link Dimension} describes it. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** The event whose rule gives the sizes that are left out; `longJump` when absent. */
    readonly kind?: Kind;

    /** How deep the sand gives under a measured load; firm when absent. */
    readonly pressed?: IAutoMovieRigMaterial.IPressed;

    /** Colors in place of the authored ones, by part, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<"board" | "sand", string>>>;
  }

  /**
   * Declare a jump's board and sand as one part level with the runway, the take-off line on `X`
   * through `base` and the sand toward `+Z`.
   *
   * The sites are `board` and `sand`, the top of each. Wood and sand weigh what they do.
   *
   * @param params The event and any size in place of its rule's or of {@link REFERENCE}.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareJumpPitPart(params);
  }
}

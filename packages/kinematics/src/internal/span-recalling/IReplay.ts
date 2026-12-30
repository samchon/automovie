import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import type { ISpanWork } from "../span-correcting/ISpanWork";
import type { IPoseHistory } from "../target-solving/IPoseHistory";
import type { IPosedTarget } from "../target-solving/IPosedTarget";

/** Work of a single play, paired with the corresponding play of the preceding edition. */
export interface IReplay {
  readonly now: IReplay.IHistory;
  before?: IReplay.IHistory;
  poses?: IPoseHistory;
  /** Furthest pose or remembered value read by the current solve. */
  through?: number;
  clock?: {
    readonly moments: ITimed["staging"]["moments"];
    readonly durations: ITimed["staging"]["durations"];
    readonly seconds: Float64Array;
    readonly name: (second: number) => string;
  };
  current?: ITimed;
  ground?: IReplay.IGround;
  comparison?: {
    readonly was: IReplay.IGround;
    readonly now: IReplay.IGround;
    readonly change: number;
    readonly sameClock: boolean;
    readonly prefixes: Map<IAutoMovieStagedCurve, IReplay.IPrefix>;
  };
}

export namespace IReplay {
  /** Exact agreement of two curves before the next knot, local to one comparison. */
  export interface IPrefix {
    readonly other: IAutoMovieStagedCurve;
    /** A shared input may split into separate curves after an edit. */
    alternatives?: Map<IAutoMovieStagedCurve, IPrefix>;
    next: number;
    until: number;
    rest?: boolean;
  }

  /** Only the inputs and completed results pass to a later edition. */
  export interface IHistory {
    /** Changed statement numbering permits only independently matched pose requests. */
    readonly componentsOnly?: true;
    readonly targets: (ISolve<IPosedTarget | null> | null)[];
    readonly spans: (ISolve<ISpanWork> | null)[];
    readonly folds: IFold[];
    worlds?: Map<string, {
      readonly before: Omit<ITimed, "passes" | "replay">;
      readonly after: Omit<ITimed, "passes" | "replay">;
      readonly movement: IMovement;
    }>;
  }

  /** The common declarations and clock, without the services of the request. */
  export type IGround = Pick<ITimed,
    "staging" | "schedule" | "reads" | "begin" | "cut" | "rates" | "holders" |
    "opened" | "tracks" | "struck" | "touches" | "ways" | "rigs" | "rolling" | "demand" | "weights">;
  export interface ISolve<Value> {
    readonly ground: IGround;
    /** A preview can read beyond the target or span it helps solve. */
    readonly through: number;
    readonly pieces: readonly IAutoMovieResolvedPieces[];
    readonly inputs: unknown;
    readonly value: Value;
    readonly folded: readonly IFold[];
    readonly changes: readonly IPoseHistory.IChange[];
  }

  /** Which first piece each piece was compared with, and which ones stood apart. */
  export interface IFold {
    readonly curve: IAutoMovieStagedCurve;
    readonly from: Int32Array;
    readonly result: IAutoMovieStagedCurve | Float64Array;
  }
}

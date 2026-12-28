import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerQueryContext,
} from "@automovie/interface";

import type { IFrame } from "./IFrame";
import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import type { IForest } from "./inputs/IForest";
import type { ISelection } from "./inputs/ISelection";

/** One outermost request with everything that runs inside it. */
export interface IRequest extends ISelection {
  readonly store: IStore;
  readonly number: number;

  /** The declarations it began with, and those of other entries that it asked. */
  readonly base: IForest;
  readonly bases: Set<IForest>;

  /** Proofs for entry answers read under other declarations, valid until a record changes. */
  borrowed?: Map<IForest, Map<IRecord, boolean>>;

  /** The computations that run now, outermost first, with their names. */
  readonly running: Map<string, string>;

  /** Records without an address, with the address that another version of them holds in this request. */
  readonly aside: Map<string, { readonly unit: string; readonly record: IRecord }>;

  /** The addresses with further versions that were asked for. */
  readonly units: Set<string>;

  /** Records that ran in this request, and those that lost their last reader. */
  readonly admitted: Set<IRecord>;
  readonly loose: Set<IRecord>;

  /** Where reads are written now, and the only context that is valid. */
  frame?: IFrame;
  context?: IAutoMovieCompilerQueryContext;

  /** The finding that was thrown to end the request. */
  refusal?: IAutoMovieCompilerFinding<"cycle">;
}

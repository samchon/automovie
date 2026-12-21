import type { IAutoMovieCompilerExecution } from "../../session";
import type { IAllocation } from "./IAllocation";
import type { IIntern } from "./IIntern";
import type { IMemo } from "./IMemo";
import type { IQuery } from "./IQuery";

export interface IStore {
  readonly capacity: number;
  readonly observe?: IAutoMovieCompilerExecution.Observe;
  readonly queries: Map<string, IQuery>;
  readonly handles: WeakSet<object>;
  readonly memos: Map<string, IMemo>;
  readonly interned: Map<string, IIntern>;
  values: WeakMap<object, IIntern>;
  readonly allocations: Map<object, IAllocation>;
  bytes: number;
  peak: number;
  revision: number;
  accessClock: number;
  insertions: number;
  enabled: boolean;
  capture?: {
    readonly rows: Map<string, ReturnType<IQuery["execute"]>>;
    readonly memos: Set<IMemo>;
  };
  restore?: ReadonlyMap<string, ReturnType<IQuery["execute"]>>;
}

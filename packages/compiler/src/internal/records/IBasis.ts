import type { IEdge } from "./IEdge";
import type { IRead } from "./IRead";
import type { IRecord } from "./IRecord";

/** Direct reads in execution order, shared without copying each descendant into every parent. */
export interface IBasis {
  readonly edges: readonly IEdge[];

  /** Named input reads, numbered child calls, or null for an index under an inline root. */
  readonly reads: ReadonlyMap<
    string | number,
    IRead | null | { readonly record: IRecord; readonly roots: readonly string[] }
  >;
}

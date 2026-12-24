import type { IEdge } from "./IEdge";
import type { IPlace } from "./IPlace";
import type { IRecord } from "./IRecord";
import type { IRecordEdge } from "./IRecordEdge";
import type { IRoot } from "./inputs/IRoot";

/**
 * Where reads are written down while a computation runs. A nested request of the
 * same computation has a frame of its own that shares `edges` and `called`.
 */
export interface IFrame extends IPlace {
  /** What the running computation saw when it began. */
  readonly start: IPlace;

  /** Inline declarations that the running computation itself laid over its start. */
  readonly inner: readonly IRoot[];

  /** Null in the operation of a request, which is kept nowhere. */
  readonly edges: IEdge[] | null;

  /** The edges to records again, so that a repeated call adds none. */
  readonly called: Map<IRecord, IRecordEdge[]>;

  /** Whether an answer that is plain data rests on what is read here. */
  readonly plain: boolean;
}

import type { IEdge } from "./IEdge";
import type { IPlace } from "./IPlace";
import type { IRecord } from "./IRecord";
import type { IRecordEdge } from "./IRecordEdge";
import type { collectAdmissions } from "./collectAdmissions";
import type { IRoot } from "./inputs/IRoot";

/**
 * Where reads are written down while a computation runs. A nested request of the
 * same computation has a frame of its own that shares the edges and their read tables.
 */
export interface IFrame extends IPlace {
  /** What the running computation saw when it began. */
  readonly start: IPlace;

  /** Inline declarations that the running computation itself laid over its start. */
  readonly inner: readonly IRoot[];

  /** Length-prefixed forest stamp and ordered overlay provenance key for `inputs` deduplication. */
  readonly inputScope: string;

  /** Allocate a table only on the first read of its kind, even if that read is nested. */
  readonly reads: {
    /** Whether the computation used the request to dispatch into session providers. */
    used: boolean;
    /** Observe direct reads of a live local entry while collecting a trace. */
    edition?: ((address: string, version?: string) => void) | undefined;
    /** A discarded child supplied reads, but no portable dependency identity. */
    caught?: true;
    /** This computation called trace and can return the observed identity itself. */
    observesTrace?: true;
    /** Replaying this result cannot recover the missing observations. */
    incompleteTrace?: true;
    /** Prior reads of records with dependencies, grouped by record. */
    called?: Map<IRecord, IRecordEdge | Set<string>>;
    /** Temporary references until the frame commits its edges or unwinds. */
    pending?: Set<IRecord>;
    /** Inputs read across the computation's forest stamps and overlays. */
    inputs?: IFrame["inputs"];
    /** Invariant answers held by the computation. */
    lent?: Set<IRecord>;
  };

  /** Null in the operation of a request, which is kept nowhere. */
  readonly edges: IEdge[] | null;

  /** Deduplication table of already-recorded input reads per forest stamp in this frame. */
  readonly inputs: Map<string, "presence" | "value" | "index">;

  /** Collect refusals of the outer declarations or an overlay that a query added. */
  admissions?: ReturnType<typeof collectAdmissions>;
}

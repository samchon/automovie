import type { IInputEdge } from "./IInputEdge";
import type { IRecordEdge } from "./IRecordEdge";

/** One thing that a computation read, and what it saw there. */
export type IEdge = IInputEdge | IRecordEdge;

import type { IModelContext } from "./IModelContext";
import type { IModelLaidService } from "./IModelLaidService";

/** A part laid by the parts it names, with its service bound to its shape. */
export interface IModelLaying {
  /** What it reads. */
  readonly reads: IModelLaidService.IReads;

  /** Whether it is left out, once those are placed. */
  readonly leaves: (context: IModelContext) => boolean;

  /** Computes it, once those are placed. */
  readonly lay: (context: IModelContext) => IModelLaidService.ILaid;
}

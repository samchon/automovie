import type { ISourceModule } from "./ISourceModule";
import type { ISourceNode } from "./ISourceNode";

/** A node together with the names visible where it is written. */
export interface ISourcePlace {
  /** The node itself. */
  readonly node: ISourceNode;

  /** The file that holds it. */
  readonly module: ISourceModule;

  /** Declarations of the enclosing namespace, or `null` at the top level. */
  readonly block: ReadonlyMap<string, ISourceNode> | null;

  /** Type arguments bound to the type parameters in scope. */
  readonly bound: ReadonlyMap<string, ISourcePlace>;
}

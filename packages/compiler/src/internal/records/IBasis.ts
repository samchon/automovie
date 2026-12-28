import type { IEdge } from "./IEdge";
import type { IRead } from "./IRead";

/** Everything in the declarations that an answer rests on, as seen by whoever reads the answer. */
export interface IBasis {
  /** What the record read itself when this was made. A record that ran again has another list. */
  readonly edges: readonly IEdge[];

  /**
   * Each place once, by its name. What stands in an inline declaration that a computation on the
   * way added is left out.
   */
  readonly reads: ReadonlyMap<string, IRead>;

  /** Whether a list of ids is among them, which no reader may ask for over a declaration of its own. */
  readonly isIndexed: boolean;

  /** Whether that happened on the way, so that no list of places can say what the answer rests on. */
  readonly isOpen: boolean;
}

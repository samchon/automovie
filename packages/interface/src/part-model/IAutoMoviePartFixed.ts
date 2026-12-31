import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMoviePartRef } from "./IAutoMoviePartRef";

/**
 * Permanent rigid connection aligning two ports with zero relative motion.
 *
 * A leaf that `yields` as a cord or a sheet may be the target of several, one for each place at
 * which it is held. The one with the least key among the `joins` places it at rest. The two
 * ports of every other one must meet there, and a finding tells how far they miss.
 */
export interface IAutoMoviePartFixed {
  readonly type: "fixed";

  /** Supporting port reference on the source occurrence. */
  readonly from: IAutoMoviePartRef;

  /** Base port reference on the target occurrence. */
  readonly to: IAutoMoviePartRef;

  /** Draw choice conditions gating whether this join applies. */
  readonly when?: IAutoMovieModelDeclaration.IOccurrence["when"];
}

import type { IAutoMovieRigCoupling } from "../../rig/IAutoMovieRigCoupling";
import type { IAutoMovieModelCouplingFormula } from "./IAutoMovieModelCouplingFormula";
import type { IAutoMovieModelCouplingLine } from "./IAutoMovieModelCouplingLine";
import type { IAutoMovieModelCouplingLinkage } from "./IAutoMovieModelCouplingLinkage";
import type { IAutoMovieModelCouplingPassing } from "./IAutoMovieModelCouplingPassing";
import type { IAutoMovieModelCouplingPickup } from "./IAutoMovieModelCouplingPickup";
import type { IAutoMovieModelCouplingStroke } from "./IAutoMovieModelCouplingStroke";

/**
 * A coupling as a model states it: one of its rig, a formula, or a mechanism between two of its
 * joints that is measured on its parts. The compiled model publishes the last two as a `table`,
 * and a `stroke` as a `sum`, so a rig knows its own forms alone.
 *
 * A pose of the model follows a `table`, and a `sum` that keeps one value of 0, where they
 * always bind and name joints of one axis. Of a `sum` the first term is the follower, and
 * states no table. At rest all of them are 0. A state may name the follower in place of a
 * single leader, unless the coupling `holds` or one place of the follower is several of its
 * leader.
 *
 * Of a joint and its leader, the one that states no `travel` takes the range the
 * coupling gives it. An endless joint gives none, and a `table` states its own
 * range.
 */
export type IAutoMovieModelCoupling =
  | IAutoMovieRigCoupling
  | IAutoMovieModelCouplingFormula
  | IAutoMovieModelCouplingLinkage
  | IAutoMovieModelCouplingLine
  | IAutoMovieModelCouplingPassing
  | IAutoMovieModelCouplingPickup
  | IAutoMovieModelCouplingStroke;

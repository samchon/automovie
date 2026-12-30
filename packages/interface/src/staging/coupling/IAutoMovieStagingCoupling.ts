import type { IAutoMovieCompilerNode } from "../../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieRigCouplingSum } from "../../rig/IAutoMovieRigCouplingSum";
import type { IAutoMovieRigCouplingTable } from "../../rig/IAutoMovieRigCouplingTable";
import type { IAutoMovieStagingInterval } from "../term/IAutoMovieStagingInterval";
import type { IAutoMovieStagingCouplingMember } from "./IAutoMovieStagingCouplingMember";

/**
 * A tie between coordinates that lasts for a time, in the forms that a rig states for its
 * own ones.
 *
 * The coordinates may belong to several bodies, such as the fingers of a glove and those of
 * the hand in it, or be directions of a relation, such as the turn and the advance of a nut
 * on its thread.
 */
export interface IAutoMovieStagingCoupling extends IAutoMovieCompilerNode {
  /** The variant. */
  readonly type: "coupling";

  /** When it holds. */
  readonly during: IAutoMovieStagingInterval;

  /** The tie, without the `holds` of a rig, which tells what a gear inside of one body bears. */
  readonly tie:
    | Omit<IAutoMovieRigCouplingSum<IAutoMovieStagingCouplingMember>, "id" | "holds">
    | Omit<IAutoMovieRigCouplingTable<IAutoMovieStagingCouplingMember>, "id" | "holds" | "closed">;
}

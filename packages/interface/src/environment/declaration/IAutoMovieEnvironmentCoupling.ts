import type { IAutoMovieRigCouplingSum } from "../../rig/IAutoMovieRigCouplingSum";
import type { IAutoMovieRigCouplingTable } from "../../rig/IAutoMovieRigCouplingTable";
import type { IAutoMovieRigCouplingTie } from "../../rig/IAutoMovieRigCouplingTie";

/**
 * A joint of one thing in a place that follows joints of others there, such as a landing
 * door that opens with the door of the lift, a gate that falls as its counterweight rises,
 * or the pointer over a lift that shows its floor.
 *
 * It has the forms that a rig states between its own coordinates and always binds. Of a
 * `sum`, whose range is 0, the first term is the follower and states no table. It holds for
 * every state of the place, while the values that the place declares for its rest have to
 * fit it. A table needs no rows over the whole range of its leader: beyond the outer ones
 * the follower stays.
 */
export type IAutoMovieEnvironmentCoupling =
  | Omit<IAutoMovieRigCouplingSum<IAutoMovieEnvironmentCoupling.IJoint>, "id" | keyof IAutoMovieRigCouplingTie>
  | Omit<IAutoMovieRigCouplingTable<IAutoMovieEnvironmentCoupling.IJoint>, "id" | "repeats" | keyof IAutoMovieRigCouplingTie>;
export namespace IAutoMovieEnvironmentCoupling {
  /** A joint of a placed thing, or the way of a car. */
  export interface IJoint {
    /**
     * The path of the placement, such as entry, storey and opening of a door. It starts at the
     * entry where the place states the coupling, and below it where its content does.
     *
     * The path of a carrier means the ways of its cars along the whole way, in metres as the
     * carrier counts them. The one of its stop means their ways past that stop, 0 there. On a
     * closed way both run from its start to its end.
     */
    readonly thing: readonly string[];

    /** The joint of its model, or the id of the car. */
    readonly joint: string;
  }
}

import type { IAutoMovieRigCouplingLatch } from "./IAutoMovieRigCouplingLatch";
import type { IAutoMovieRigCouplingLoop } from "./IAutoMovieRigCouplingLoop";
import type { IAutoMovieRigCouplingRod } from "./IAutoMovieRigCouplingRod";
import type { IAutoMovieRigCouplingSum } from "./IAutoMovieRigCouplingSum";
import type { IAutoMovieRigCouplingSwing } from "./IAutoMovieRigCouplingSwing";
import type { IAutoMovieRigCouplingTable } from "./IAutoMovieRigCouplingTable";

/** A condition between coordinates or frames of one rig that always holds. */
export type IAutoMovieRigCoupling =
  | IAutoMovieRigCouplingSum
  | IAutoMovieRigCouplingTable
  | IAutoMovieRigCouplingRod
  | IAutoMovieRigCouplingSwing
  | IAutoMovieRigCouplingLoop
  | IAutoMovieRigCouplingLatch;

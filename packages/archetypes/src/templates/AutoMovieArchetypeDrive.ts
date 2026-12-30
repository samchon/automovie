import type {
  IAutoMovieModelCouplingLinkage,
  IAutoMovieModelDeclaration,
  IAutoMovieRigCouplingLatch,
  IAutoMovieRigCouplingLoop,
  IAutoMovieRigCouplingRod,
  IAutoMovieRigCouplingSum,
  IAutoMovieRigCouplingTable,
} from "@automovie/interface";

import { declareDriveFollow } from "../internal/templates/declareDriveFollow";
import { declareDriveGear } from "../internal/templates/declareDriveGear";
import { declareDriveCrank } from "../internal/templates/declareDriveCrank";
import { declareDriveSwing } from "../internal/templates/declareDriveSwing";
import { declareDriveCam } from "../internal/templates/declareDriveCam";
import { declareDriveStep } from "../internal/templates/declareDriveStep";
import { declareDriveCatchAtHome } from "../internal/templates/declareDriveCatchAtHome";
import { declareDriveBrake } from "../internal/templates/declareDriveBrake";
import { declareDrivePin } from "../internal/templates/declareDrivePin";

/** Relations between named coordinates. Angles are degrees and lengths are metres. */
export namespace AutoMovieArchetypeDrive {
  export interface IPair {
    readonly id: string;
    readonly leader: string;
    readonly follower: string;
  }

  /** A linear follower, including its signed direction and rest offset. */
  export function follow(
    pair: IPair,
    ratio?: number,
    offset?: number,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieRigCouplingSum, string> {
    return declareDriveFollow(pair, ratio, offset);
  }

  /** Two external gears turn in opposite directions. Both tooth counts are positive safe integers. */
  export function gear(pair: IPair, driverTeeth: number, drivenTeeth: number): IAutoMovieRigCouplingSum {
    return declareDriveGear(pair, driverTeeth, drivenTeeth);
  }

  /** A full revolution uses a rod. Use swing for a linkage limited by its end positions. */
  export function crank(pair: IPair, sizes: Pick<IAutoMovieRigCouplingRod, "crank" | "rod" | "offset" | "dead">): IAutoMovieRigCouplingRod {
    return declareDriveCrank(pair, sizes);
  }

  /** A limited swing keeps the stated points the same distance apart. */
  export function swing(pair: IPair, ends: Pick<IAutoMovieModelCouplingLinkage, "point" | "against" | "along" | "within">): IAutoMovieModelCouplingLinkage {
    return declareDriveSwing(pair, ends);
  }

  /** One complete round, with the follower at its starting height again at the last row. */
  export function cam(pair: IPair, rows: IAutoMovieRigCouplingTable["rows"]): IAutoMovieRigCouplingTable {
    return declareDriveCam(pair, rows);
  }

  /** Tooth spacing in follower units and the direction in which the ratchet advances. */
  export type ITooth = Required<NonNullable<IAutoMovieRigCouplingTable["oneWay"]>>;

  /** A ratchet advances one tooth per working stroke. */
  export function step(
    pair: IPair,
    stroke: number,
    tooth: ITooth,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieRigCouplingTable, string> {
    return declareDriveStep(pair, stroke, tooth);
  }

  /** A catch keeps its follower at home until released. */
  export function catchAtHome(pair: IPair, until?: number): IAutoMovieRigCouplingSum {
    return declareDriveCatchAtHome(pair, until);
  }

  /** A brake holds its follower wherever it stands. */
  export function brake(pair: IPair, free: IAutoMovieRigCouplingLatch["free"]): IAutoMovieRigCouplingLatch {
    return declareDriveBrake(pair, free);
  }

  /** Close two branches on named links or sites, stating the directions held. */
  export function pin(id: string, a: string, b: string, hold: IAutoMovieRigCouplingLoop["hold"]): IAutoMovieRigCouplingLoop {
    return declareDrivePin(id, a, b, hold);
  }
}

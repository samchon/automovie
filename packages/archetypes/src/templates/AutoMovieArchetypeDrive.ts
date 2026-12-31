import type {
  IAutoMovieModelCouplingFormula,
  IAutoMovieModelCouplingLinkage,
  IAutoMovieModelCouplingStroke,
  IAutoMovieModelDeclaration,
  IAutoMovieRigChannel,
  IAutoMovieRigCouplingLatch,
  IAutoMovieRigCouplingLoop,
  IAutoMovieRigCouplingRod,
  IAutoMovieRigCouplingSum,
  IAutoMovieRigCouplingTable,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { declareDriveBrake } from "../internal/templates/declareDriveBrake";
import { declareDriveCam } from "../internal/templates/declareDriveCam";
import { declareDriveCrank } from "../internal/templates/declareDriveCrank";
import { declareDriveFollow } from "../internal/templates/declareDriveFollow";
import { declareDriveFreewheel } from "../internal/templates/declareDriveFreewheel";
import { declareDriveGear } from "../internal/templates/declareDriveGear";
import { declareDriveHold } from "../internal/templates/declareDriveHold";
import { declareDriveNotch } from "../internal/templates/declareDriveNotch";
import { declareDrivePawl } from "../internal/templates/declareDrivePawl";
import { declareDrivePin } from "../internal/templates/declareDrivePin";
import { declareDrivePush } from "../internal/templates/declareDrivePush";
import { declareDriveRelease } from "../internal/templates/declareDriveRelease";
import { declareDriveScrew } from "../internal/templates/declareDriveScrew";
import { declareDriveStep } from "../internal/templates/declareDriveStep";
import { declareDriveStroke } from "../internal/templates/declareDriveStroke";
import { declareDriveSwing } from "../internal/templates/declareDriveSwing";
import { declareDriveUnwind } from "../internal/templates/declareDriveUnwind";

/** Relations between named coordinates. Angles are degrees and lengths are metres. */
export namespace AutoMovieArchetypeDrive {
  type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  type Bound<Value> = IAutoMovieModelDeclaration.IBind<Value, string>;

  export interface IPair {
    readonly id: string;
    readonly leader: string;
    readonly follower: string;
  }

  /** A coordinate and the closed interval in which a condition holds. */
  export interface ICondition {
    readonly by: string;
    readonly from: Measure;
    readonly to: Measure;
  }

  /** A fixed signed follower ratio, always or while every condition holds. */
  export function follow(
    pair: IPair,
    ratio?: Measure,
    offset?: Measure,
    conditions?: readonly ICondition[],
  ): Bound<IAutoMovieRigCouplingSum> {
    return declareDriveFollow(pair, ratio, offset, conditions);
  }

  /** Both coordinates go their whole ways from 0 together. */
  export function stroke(
    pair: IPair,
    travel?: Measure,
  ): Bound<IAutoMovieModelCouplingStroke> {
    return declareDriveStroke(pair, travel);
  }

  /** The slide goes one signed pitch for each full turn of the leader. */
  export function screw(
    pair: IPair,
    pitch: Measure,
  ): Bound<IAutoMovieRigCouplingSum> {
    return declareDriveScrew(pair, pitch);
  }

  /** Two external gears turn in opposite directions. Both tooth counts are positive safe integers. */
  export function gear(pair: IPair, driverTeeth: number, drivenTeeth: number): IAutoMovieRigCouplingSum {
    return declareDriveGear(pair, driverTeeth, drivenTeeth);
  }

  /** A full revolution uses a rod. Use swing for a linkage limited by its end positions. */
  export function crank(
    pair: IPair,
    sizes: Bound<Pick<IAutoMovieRigCouplingRod, "crank" | "rod" | "offset" | "dead">>,
  ): Bound<IAutoMovieRigCouplingRod> {
    return declareDriveCrank(pair, sizes);
  }

  /** A limited swing keeps the stated points the same distance apart. */
  export function swing(
    pair: IPair,
    ends: Bound<Pick<IAutoMovieModelCouplingLinkage, "point" | "against" | "along" | "within">>,
  ): Bound<IAutoMovieModelCouplingLinkage> {
    return declareDriveSwing(pair, ends);
  }

  /** One complete round, with the follower at its starting height again at the last row. */
  export function cam(
    pair: IPair,
    rows: Bound<IAutoMovieRigCouplingTable["rows"]>,
  ): Bound<IAutoMovieRigCouplingTable> {
    return declareDriveCam(pair, rows);
  }

  /** Tooth spacing in follower units and the direction in which the ratchet advances. */
  export interface ITooth {
    readonly toward: "greater" | "smaller";
    readonly pitch: Measure;
  }

  /** A ratchet advances one tooth per working stroke. */
  export function step(
    pair: IPair,
    stroke: Measure,
    tooth: ITooth,
  ): Bound<IAutoMovieRigCouplingTable> {
    return declareDriveStep(pair, stroke, tooth);
  }

  /** A brake holds its follower wherever it stands. */
  export function brake(
    pair: IPair,
    free: Bound<IAutoMovieRigCouplingLatch["free"]>,
  ): Bound<IAutoMovieRigCouplingLatch> {
    return declareDriveBrake(pair, free);
  }

  /** Close two branches on named links or sites, stating the directions held. */
  export function pin(id: string, a: string, b: string, hold: IAutoMovieRigCouplingLoop["hold"]): IAutoMovieRigCouplingLoop {
    return declareDrivePin(id, a, b, hold);
  }

  /** A turning leader carries the follower by a ratio one way, and the follower may run ahead. */
  export interface IFreewheel {
    readonly id: string;
    readonly leader: string;
    readonly follower: string;
    readonly ratio: Measure;
    readonly ahead: "greater" | "smaller";
    readonly while?: readonly ICondition[];
  }

  /** A free wheel with a fixed ratio and one direction in which the follower may run ahead. */
  export function freewheel(input: IFreewheel): Bound<IAutoMovieRigCouplingTable> {
    return declareDriveFreewheel(input);
  }

  /** Holds a coordinate at one value while every release rests. */
  export interface IHold {
    readonly id: string;
    readonly held: string;
    readonly at?: Measure;
    readonly while: readonly ICondition[];
  }

  /** Hold a coordinate at a stated value, or 0, while every entry of `while` holds. */
  export function hold(input: IHold): Bound<IAutoMovieRigCouplingSum> {
    return declareDriveHold(input);
  }

  /** What is drawn back stays at the last notch it passed until `by` passes `freed`. */
  export interface INotch {
    readonly id: string;
    readonly drawn: string;
    readonly by: string;
    readonly freed: Measure;
    readonly notches: readonly Measure[];
  }

  /** A catch at each notch, released when `by` passes `freed`. */
  export function notch(input: INotch): Bound<IAutoMovieRigCouplingSum> {
    return declareDriveNotch(input);
  }

  /** A pusher holds the pushed coordinate at least at its own share of the stroke. */
  export interface IPush {
    readonly id: string;
    readonly pushed: string;
    readonly by: string;
    readonly way: Measure;
    readonly stroke: Measure;
  }

  /** The pushed coordinate stays ahead of the shared stroke and never behind it. */
  export function push(input: IPush): Bound<IAutoMovieRigCouplingSum> {
    return declareDrivePush(input);
  }

  /** A ratchet that never returns past the last tooth it passed within a stated range. */
  export interface IPawl {
    readonly id: string;
    readonly turned: string;
    readonly range: Bound<IAutoMovieRigRange>;
    readonly toward: "greater" | "smaller";
    readonly tooth?: Measure;
    readonly while?: readonly ICondition[];
  }

  /** One joint goes toward a direction and never back past its last tooth. */
  export function pawl(input: IPawl): Bound<IAutoMovieRigCouplingSum> {
    return declareDrivePawl(input);
  }

  /** A channel that no part shows, 0 while a catch holds and up to 1 when released. */
  export function release(id: string): IAutoMovieRigChannel {
    return declareDriveRelease(id);
  }

  /** The roll's full radius, core radius, retained share and unit of lost radius. */
  export interface IUnwindInput {
    readonly full: Measure;
    readonly core: Measure;
    readonly retained: Measure;
    readonly unit: "m" | "share";
  }

  /** The thinning coupling, the greatest loss and the radius that then remains. */
  export interface IUnwind {
    readonly coupling: Bound<IAutoMovieModelCouplingFormula>;
    readonly most: Measure;
    readonly left: Measure;
  }

  /** Thinning of a roll by the share that has left it. */
  export function unwind(pair: IPair, input: IUnwindInput): IUnwind {
    return declareDriveUnwind(pair, input);
  }
}

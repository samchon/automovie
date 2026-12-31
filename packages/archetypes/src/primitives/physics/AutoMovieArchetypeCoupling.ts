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

import { declareCouplingAckermann } from "../../internal/primitives/coupling/declareCouplingAckermann";
import { declareCouplingBrake } from "../../internal/primitives/coupling/declareCouplingBrake";
import { declareCouplingCam } from "../../internal/primitives/coupling/declareCouplingCam";
import { declareCouplingChannel } from "../../internal/primitives/coupling/declareCouplingChannel";
import { declareCouplingCrank } from "../../internal/primitives/coupling/declareCouplingCrank";
import { declareCouplingFollow } from "../../internal/primitives/coupling/declareCouplingFollow";
import { declareCouplingFreewheel } from "../../internal/primitives/coupling/declareCouplingFreewheel";
import { declareCouplingGear } from "../../internal/primitives/coupling/declareCouplingGear";
import { declareCouplingHold } from "../../internal/primitives/coupling/declareCouplingHold";
import { declareCouplingNotch } from "../../internal/primitives/coupling/declareCouplingNotch";
import { declareCouplingPawl } from "../../internal/primitives/coupling/declareCouplingPawl";
import { declareCouplingPin } from "../../internal/primitives/coupling/declareCouplingPin";
import { declareCouplingPush } from "../../internal/primitives/coupling/declareCouplingPush";
import { declareCouplingRelease } from "../../internal/primitives/coupling/declareCouplingRelease";
import { declareCouplingScrew } from "../../internal/primitives/coupling/declareCouplingScrew";
import { declareCouplingStep } from "../../internal/primitives/coupling/declareCouplingStep";
import { declareCouplingStroke } from "../../internal/primitives/coupling/declareCouplingStroke";
import { declareCouplingSwing } from "../../internal/primitives/coupling/declareCouplingSwing";
import { declareCouplingUnwind } from "../../internal/primitives/coupling/declareCouplingUnwind";

/** Relations between named coordinates. Angles are degrees and lengths are metres. */
export namespace AutoMovieArchetypeCoupling {
  type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  type Bound<Value> = IAutoMovieModelDeclaration.IBind<Value, string>;

  /** A leader and follower coordinate named within the rig. */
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

  /** One rig scalar with its unit, range, rest value and optional limits. */
  export type IChannel = IAutoMovieModelDeclaration.IBind<IAutoMovieRigChannel, string>;

  /** Wheelbase, track and steering ratio of one Ackermann steering geometry. */
  export interface IAckermann {
    /** Distance between the two axles in metres. */
    readonly wheelbase: Measure;
    /** Distance between the two wheel centres in metres. */
    readonly track: Measure;
    /** Steering input degrees for one axle-centre degree. */
    readonly ratio: Measure;
  }

  /** One symbolic formula term over the steering input `"leader"`. */
  export type AckermannTerm = IAutoMovieModelDeclaration.IBind<
    IAutoMovieModelCouplingFormula.ITerm,
    string
  >;

  /** Both road-wheel angle formulas of an Ackermann steering geometry. */
  export interface IAckermannSteering {
    /** Formula term for the wheel on the `+X` side for a positive turn. */
    readonly left: AckermannTerm;
    /** Formula term for the wheel on the `-X` side for a positive turn. */
    readonly right: AckermannTerm;
  }

  /** One rig channel in its declared unit, with `null` range when unbounded. */
  export function channel(input: IChannel): IChannel {
    return declareCouplingChannel(input);
  }

  /** A fixed signed follower ratio, always or while every condition holds. */
  export function follow(
    pair: IPair,
    ratio?: Measure,
    offset?: Measure,
    conditions?: readonly ICondition[],
  ): Bound<IAutoMovieRigCouplingSum> {
    return declareCouplingFollow(pair, ratio, offset, conditions);
  }

  /** Both coordinates go their whole ways from 0 together. */
  export function stroke(
    pair: IPair,
    travel?: Measure,
  ): Bound<IAutoMovieModelCouplingStroke> {
    return declareCouplingStroke(pair, travel);
  }

  /** The slide goes one signed pitch for each full turn of the leader. */
  export function screw(
    pair: IPair,
    pitch: Measure,
  ): Bound<IAutoMovieRigCouplingSum> {
    return declareCouplingScrew(pair, pitch);
  }

  /** Two external gears turn in opposite directions. Both tooth counts are positive safe integers. */
  export function gear(pair: IPair, driverTeeth: number, drivenTeeth: number): IAutoMovieRigCouplingSum {
    return declareCouplingGear(pair, driverTeeth, drivenTeeth);
  }

  /** A full revolution uses a rod. Use swing for a linkage limited by its end positions. */
  export function crank(
    pair: IPair,
    sizes: Bound<Pick<IAutoMovieRigCouplingRod, "crank" | "rod" | "offset" | "dead">>,
  ): Bound<IAutoMovieRigCouplingRod> {
    return declareCouplingCrank(pair, sizes);
  }

  /** A limited swing keeps the stated points the same distance apart. */
  export function swing(
    pair: IPair,
    ends: Bound<Pick<IAutoMovieModelCouplingLinkage, "point" | "against" | "along" | "within">>,
  ): Bound<IAutoMovieModelCouplingLinkage> {
    return declareCouplingSwing(pair, ends);
  }

  /** One complete round, with the follower at its starting height again at the last row. */
  export function cam(
    pair: IPair,
    rows: Bound<IAutoMovieRigCouplingTable["rows"]>,
  ): Bound<IAutoMovieRigCouplingTable> {
    return declareCouplingCam(pair, rows);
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
    return declareCouplingStep(pair, stroke, tooth);
  }

  /** A brake holds its follower wherever it stands. */
  export function brake(
    pair: IPair,
    free: Bound<IAutoMovieRigCouplingLatch["free"]>,
  ): Bound<IAutoMovieRigCouplingLatch> {
    return declareCouplingBrake(pair, free);
  }

  /** Close two branches on named links or sites, stating the directions held. */
  export function pin(id: string, a: string, b: string, hold: IAutoMovieRigCouplingLoop["hold"]): IAutoMovieRigCouplingLoop {
    return declareCouplingPin(id, a, b, hold);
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
    return declareCouplingFreewheel(input);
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
    return declareCouplingHold(input);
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
    return declareCouplingNotch(input);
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
    return declareCouplingPush(input);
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
    return declareCouplingPawl(input);
  }

  /** A channel that no part shows, 0 while a catch holds and up to 1 when released. */
  export function release(id: string): IAutoMovieRigChannel {
    return declareCouplingRelease(id);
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
    return declareCouplingUnwind(pair, input);
  }

  /**
   * Symmetric Ackermann steering formulas for the two wheels on one steered axle.
   *
   * Both terms read the steering input as `"leader"` and return wheel angles in degrees.
   * The left wheel on `+X` uses positive offset and turns farther inward on a positive turn.
   */
  export function ackermann(input: IAckermann): IAckermannSteering {
    return declareCouplingAckermann(input);
  }
}

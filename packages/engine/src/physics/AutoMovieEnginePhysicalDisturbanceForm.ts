import { addPhysicalDisturbanceForm } from "../internal/physical-disturbance/addPhysicalDisturbanceForm";
import { constantPhysicalDisturbanceForm } from "../internal/physical-disturbance/constantPhysicalDisturbanceForm";
import { contactPhysicalDisturbanceForm } from "../internal/physical-disturbance/contactPhysicalDisturbanceForm";
import { cubicPhysicalDisturbanceForm } from "../internal/physical-disturbance/cubicPhysicalDisturbanceForm";
import { decomposePhysicalDisturbanceForm } from "../internal/physical-disturbance/decomposePhysicalDisturbanceForm";
import { outlinePhysicalDisturbanceForm } from "../internal/physical-disturbance/outlinePhysicalDisturbanceForm";
import { PHYSICAL_SUPPORT_SPAN_CONTACTS_WORLD } from "../internal/physical-support/PHYSICAL_SUPPORT_SPAN_CONTACTS_WORLD";
import { PHYSICAL_DISTURBANCE_FORM_ZULU } from "../internal/physical-disturbance/PHYSICAL_DISTURBANCE_FORM_ZULU";
import { preparePhysicalDisturbanceFormAt } from "../internal/physical-disturbance/preparePhysicalDisturbanceFormAt";
import { preparePhysicalDisturbanceFormCapture } from "../internal/physical-disturbance/preparePhysicalDisturbanceFormCapture";
import { preparePhysicalDisturbanceFormCenter } from "../internal/physical-disturbance/preparePhysicalDisturbanceFormCenter";
import { preparePhysicalDisturbanceFormEvaluate } from "../internal/physical-disturbance/preparePhysicalDisturbanceFormEvaluate";
import { preparePhysicalDisturbanceFormParticular } from "../internal/physical-disturbance/preparePhysicalDisturbanceFormParticular";
import { preparePhysicalDisturbanceFormShift } from "../internal/physical-disturbance/preparePhysicalDisturbanceFormShift";
import { preparePhysicalDisturbanceFormValue } from "../internal/physical-disturbance/preparePhysicalDisturbanceFormValue";
import { scaledPhysicalDisturbanceForm } from "../internal/physical-disturbance/scaledPhysicalDisturbanceForm";
import { segmentedPhysicalDisturbanceForm } from "../internal/physical-disturbance/segmentedPhysicalDisturbanceForm";
import { toPhysicalSupportSpanContactsLocal } from "../internal/physical-support/toPhysicalSupportSpanContactsLocal";
import { toPhysicalSupportSpanContactsWorld } from "../internal/physical-support/toPhysicalSupportSpanContactsWorld";
import { transferPhysicalDisturbanceForm } from "../internal/physical-disturbance/transferPhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalBalanceTypes } from "./AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEnginePhysicalIcpPlanner } from "./AutoMovieEnginePhysicalIcpPlanner";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "./AutoMovieEnginePhysicalIcpPlannerTools";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "./AutoMovieEnginePhysicalPlanarPolygon";
import type { AutoMovieEnginePhysicalSupportSpanContacts } from "./AutoMovieEnginePhysicalSupportSpanContacts";

/**
 * The closed forms a disturbance response is laid from.
 *
 * The plans' capture-point forms and values, the centre of mass's response
 * to them, and the floor frame.
 */
export namespace AutoMovieEnginePhysicalDisturbanceForm {
  /** One planted foot of a disturbance span, as the span prepares it. */
  export type Foot =
    AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot;

  /**
   * Zulu's walking timing the response is laid with.
   *
   * The default swing, which IHMC 201903 gives a swing out of a fall
   * (l.709-712, l.206-216); the control period, over which recovery windows
   * count and the active set is retaken (l.68); and the shortest swing out of
   * a fall (l.412-413).
   */
  export const ZULU: Readonly<IZulu> = PHYSICAL_DISTURBANCE_FORM_ZULU;

  /** A capture point and centre of mass at an instant. */
  export interface IState {
    /** The capture point. */
    xi: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

    /** The centre of mass. */
    c: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
  }

  /**
   * One closed form of a plan's capture point from a start time.
   *
   * `q + r e^(ω u)` or `a0 + a1 u + a2 u² + a3 u³`, with `u = t - start`.
   */
  export type IForm = IFormExp | IFormPoly;

  /** A plan's capture point as consecutive closed forms. */
  export type IReference = readonly IForm[];

  /** One closed-form piece of the response. */
  export interface IPiece {
    /** When it starts, local seconds. */
    start: number;

    /** When it ends, local seconds. */
    end: number;

    /** The walking state. */
    phase: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanSample["phase"];

    /** Whether the pivot is held on the support. */
    saturated: boolean;

    /** The capture point's base form: the plan's, or the held pivot's. */
    form: IForm;

    /** The error's terms, b e^(-rate (t - start)). */
    errors: readonly IPieceError[];

    /** The centre of mass at the start. */
    c0: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
  }

  /** The world-aligned frame the support's polygons use. */
  export const WORLD: AutoMovieEnginePhysicalPlanarPolygon.IFrame = PHYSICAL_SUPPORT_SPAN_CONTACTS_WORLD;

  /** A floor point in the support's world-aligned frame. */
  export const toLocal: (
    p: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
  ) => AutoMovieEnginePhysicalPlanarPolygon.IPoint =
    toPhysicalSupportSpanContactsLocal;

  /** A point of the world-aligned frame on the floor. */
  export const toWorld: (
    p: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor =
    toPhysicalSupportSpanContactsWorld;

  /** A foot's outline on the floor. */
  export function outline(foot: Foot): AutoMovieEnginePhysicalIcpPlannerTools.IFloor[] {
    return outlinePhysicalDisturbanceForm(foot);
  }

  /** A foot as a planted contact: its outline's points on the floor. */
  export function contact(foot: Foot): AutoMovieEnginePhysicalSupportSpanContacts.IContact {
    return contactPhysicalDisturbanceForm(foot);
  }

  /** A + k b. */
  export function add(
    a: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    b: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    k: number = 1,
  ): AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
    return addPhysicalDisturbanceForm(a, b, k);
  }

  /** K p. */
  export function scaled(p: AutoMovieEnginePhysicalIcpPlannerTools.IFloor, k: number): AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
    return scaledPhysicalDisturbanceForm(p, k);
  }

  /** A capture point at rest at a point from a time. */
  export function constant(start: number, p: AutoMovieEnginePhysicalIcpPlannerTools.IFloor): IForm[] {
    return constantPhysicalDisturbanceForm(start, p);
  }

  /** A cubic from one point and rate to another, then the end at rest. */
  export function cubic(
    start: number,
    duration: number,
    from: AutoMovieEnginePhysicalIcpPlannerTools.IState,
    to: AutoMovieEnginePhysicalIcpPlannerTools.IState,
  ): IForm[] {
    return cubicPhysicalDisturbanceForm(start, duration, from, to);
  }

  /**
   * A single-support plan on its own soles as closed forms.
   *
   * Entry divergence, the cubic across the switch, then exit divergence; its
   * world copies equal its sole copies on the soles it was made on.
   */
  export function segmented(
    start: number,
    plan: AutoMovieEnginePhysicalIcpPlanner.ISinglePlan,
  ): IReference {
    return segmentedPhysicalDisturbanceForm(start, plan);
  }

  /**
   * A double-support plan's cubic on fixed soles, then its end at rest.
   *
   * Its ends are carried to where their frames are.
   */
  export function transfer(
    start: number,
    plan: AutoMovieEnginePhysicalIcpPlanner.ITransferPlan,
    soles: AutoMovieEnginePhysicalIcpPlanner.ISoles,
  ): IReference {
    return transferPhysicalDisturbanceForm(start, plan, soles);
  }

  /** The reader of the form of a reference in force at a time. */
  export function prepareFormAt(reference: IReference): (t: number) => IForm {
    return preparePhysicalDisturbanceFormAt(reference);
  }

  /** The reader of a form's capture point and rate at a time. */
  export function prepareValue(
    form: IForm,
    omega: number,
  ): (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IState {
    return preparePhysicalDisturbanceFormValue(form, omega);
  }

  /** The reader of a reference's capture point and rate at a time. */
  export function prepareEvaluate(
    reference: IReference,
    omega: number,
  ): (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IState {
    return preparePhysicalDisturbanceFormEvaluate(reference, omega);
  }

  /**
   * Prepare a form's particular centre of mass under `c' = ω (ξ - c)`.
   *
   * `q + r / 2 e^(ω u)` for a constant pivot, or the cubic's (l.355-370).
   */
  export function prepareParticular(
    form: IForm,
    omega: number,
  ): (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
    return preparePhysicalDisturbanceFormParticular(form, omega);
  }

  /** The reader of a piece's capture point and rate at a time. */
  export function prepareCapture(
    piece: IPiece,
    omega: number,
  ): (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IState {
    return preparePhysicalDisturbanceFormCapture(piece, omega);
  }

  /** Prepare a piece's centre of mass reader, homogeneous term from `c0`. */
  export function prepareCenter(
    piece: IPiece,
    omega: number,
  ): (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
    return preparePhysicalDisturbanceFormCenter(piece, omega);
  }

  /** The error's split along and across the plan's motion, with their gains. */
  export function decompose(
    motion: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    error: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    omega: number,
  ): IDecomposeResultItem[] {
    return decomposePhysicalDisturbanceForm(motion, error, omega);
  }

  /** The reader of a form restarted at a time, its values unchanged. */
  export function prepareShift(
    form: IForm,
    omega: number,
  ): (start: number) => IForm {
    return preparePhysicalDisturbanceFormShift(form, omega);
  }

  /** The `ZULU`. */
  export interface IZulu {
    /** The default swing time, seconds. */
    swingTime: number;

    /** The controller's period, seconds. */
    controlDt: number;

    /** The shortest swing out of a fall, seconds. */
    minimumSwingTime: number;
  }

  /** The `kind: "exp"` variant of `IForm`: q + r e^(omega (t - start)). */
  export interface IFormExp {
    /** Discriminator of the divergent form about a constant pivot. */
    kind: "exp";

    /** When the form starts, local seconds. */
    start: number;

    /** The constant pivot. */
    q: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

    /** The capture point's offset from the pivot at the start. */
    r: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
  }

  /** The `kind: "poly"` variant of `IForm`: a cubic in u = t - start. */
  export interface IFormPoly {
    /** Discriminator of the cubic form. */
    kind: "poly";

    /** When the form starts, local seconds. */
    start: number;

    /** The cubic's coefficients a0 to a3, constant term first. */
    a: readonly [AutoMovieEnginePhysicalIcpPlannerTools.IFloor, AutoMovieEnginePhysicalIcpPlannerTools.IFloor, AutoMovieEnginePhysicalIcpPlannerTools.IFloor, AutoMovieEnginePhysicalIcpPlannerTools.IFloor];
  }

  /** One element of `errors` of `IPiece`: b e^(-rate (t - start)). */
  export interface IPieceError {
    /** The error term at the piece's start. */
    b: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

    /** The term's decay rate, per second. */
    rate: number;
  }

  /** One element of the result of `decompose`. */
  export interface IDecomposeResultItem {
    /** The error's part along or across the plan's motion. */
    b: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

    /** The part's decay rate, omega times its gain, per second. */
    rate: number;

    /** Zulu's ICP gain for the part, parallel or orthogonal. */
    gain: number;
  }
}

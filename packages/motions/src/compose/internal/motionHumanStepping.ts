import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanStep,
  IAutoMovieResolveBalanceOutcome,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanBalanceReading } from "../../everyday/internal/HumanBalanceReading";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanFrame } from "../../posture/internal/HumanFrame";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanLeg, humanLegArc } from "./AutoMovieMotionHumanLeg";
import { motionHumanChannel } from "./motionHumanChannel";
import { humanFootOffset } from "../../posture/internal/humanFootOffset";
import { planWalk } from "../locomotion/walk";
import { walkLongestStep } from "../locomotion/walk";

/*
 * The stepping solvers behind `AutoMovieMotionHumanStep`: a walk to a root
 * frame placed in an act's window, and capture steps that catch a push.
 * Both write the root and the legs as primitives and report each foot's plant
 * windows as contacts, shares of the act's duration.
 */
export namespace motionHumanStepping {
  /*
   * What a stepping solver contributes to a part.
   */
  export interface IResult {
    primitives: IAutoMovieMotionHumanPrimitive[];
    contacts: IAutoMovieMotionHumanContactWindow[];
    events: IAutoMovieMotionEvent[];
  }

  /*
   * A walk from the entry to a root frame between two instants: the walk
   * planner's root and legs, shifted to start at `from`, holding the arrival
   * stance to the act's end.
   * Parameter context: The occurrence's context.
   * Parameter props: The phases, the target and the window.
   * Returns: The primitives, plants and footfall events.
   */
  export function toward<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.IToward<Instant>,
  ): IResult {
    const feet: IAutoMovieMotionHumanActionContext["entry"]["feet"] =
      context.entry.feet;
    if (!feet.left.planted && !feet.right.planted)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "target",
        value: "airborne",
        reason: "the entry has no planted foot to step from",
        fix: "enter the act standing (a stand, a landing) or travel from a base",
      });
    const total: number = props.phases.duration;
    const from: number = props.phases.at(props.from);
    const to: number = props.phases.at(props.to);
    const target: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
      context,
      { target: props.target, seconds: from },
    );
    const walked: IAutoMovieMotionHumanActionPlan = planWalk({
      ...context,
      start: context.start + from,
      params: {
        to: target.position,
        face: HumanFrame.heading(target.rotation),
      },
    });
    if (from + walked.duration > to + 1e-9)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: props.to,
        feasible: {
          kind: "range",
          minimum: from + walked.duration,
          maximum: null,
          unit: "seconds",
        },
        reason: `the steps take ${walked.duration.toFixed(3)} s, but ${props.from} to ${props.to} lasts ${(to - from).toFixed(3)} s`,
        fix: "lengthen the window to the steps' seconds or step to a nearer target",
      });
    const merge: (base: IAutoMovieMotionHumanPosture, written: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture =
      motionHumanChannel.prepareMerge(CHANNELS);
    const shifted = (share: number): number =>
      (from + share * walked.duration) / total;
    return {
      primitives: [
        {
          channels: CHANNELS,
          from,
          to: total,
          write: (
            posture: IAutoMovieMotionHumanPosture,
            seconds: number,
            _before,
            resolution,
            projection,
          ): IAutoMovieMotionHumanPosture =>
            merge(
              posture,
              walked.posture(
                Math.min(Math.max(seconds - from, 0), walked.duration),
                CHANNELS,
                resolution,
                projection,
              ),
            ),
        },
      ],
      contacts: walked.contacts.map(
        (
          window: IAutoMovieMotionHumanContactWindow,
        ): IAutoMovieMotionHumanContactWindow => ({
          ...window,
          from: shifted(window.from),
          to: window.to >= 1 ? 1 : shifted(window.to),
        }),
      ),
      events: walked.events.map(
        (event: IAutoMovieMotionEvent): IAutoMovieMotionEvent => ({
          ...event,
          share: shifted(event.share),
        }),
      ),
    };
  }

  /*
   * The inputs of capture stepping beyond the props: the defaults it read.
   */
  export interface ICaptureInputs {
    /* A normal step's length, metres (`step.length`). */
    step: number;
    /* The swinging sole's clearance, metres (`step.clearance`). */
    clearance: number;
    /* The period of one step, seconds (`step.period`). */
    period: number;
    /* The margin the extrapolated centre keeps inside the support (`balance.margin`). */
    margin: number;
  }

  /*
   * Capture steps from the entry stance: the engine's balance outcome of the
   * impulse on the standing body, each capture step swung on the leg nearer
   * its landing point first, then alternating, one step per period from the
   * impulse's instant; the root follows the mean of the ankles.
   * Parameter context: The occurrence's context.
   * Parameter props: The phases, the impulse and its instant.
   * Parameter inputs: The defaults read.
   * Returns: The primitives, plants and `capture<k>` landing events; none when
   * the base absorbs the push.
   */
  export function capture<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.ICapture<Instant>,
    inputs: ICaptureInputs,
  ): IResult {
    const feet: IAutoMovieMotionHumanActionContext["entry"]["feet"] =
      context.entry.feet;
    if (!feet.left.planted || !feet.right.planted)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "impulse",
        value: "unplanted",
        reason: "capture steps start from a stance on both feet",
        fix: "enter the act standing on both feet",
      });
    const total: number = props.phases.duration;
    const at: number = props.phases.at(props.at);
    const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
    const placed: HumanBalanceReading.IPlaced = HumanBalanceReading.placement(
      body,
      context.entry.posture,
    );
    const floor: number =
      placed.base.reduce(
        (sum: number, point: IAutoMovieVector3): number => sum + point.y,
        0,
      ) / placed.base.length;
    const hip: number =
      (body.rest.get("leftUpperLeg")!.y + body.rest.get("rightUpperLeg")!.y) /
      2;
    const outcome: IAutoMovieResolveBalanceOutcome.IOutcome =
      AutoMovieEngineKinematics.resolveAutoMovieBalanceOutcome({
        centre: placed.centre,
        velocity: { x: 0, y: 0, z: 0 },
        mass: body.massModel.mass,
        impulse: props.impulse,
        length: placed.centre.y - floor,
        support: placed.base,
        reach: walkLongestStep() * hip,
        margin: inputs.margin,
        step: inputs.step,
      });
    if (outcome.outcome === "fall")
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "impulse",
        value: Math.hypot(props.impulse.x, props.impulse.z),
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: outcome.bounds.step,
          unit: "newton-seconds",
        },
        reason: `the push carries the extrapolated centre beyond what capture steps reach`,
        fix: "use a fall, or a smaller impulse",
      });
    if (outcome.outcome === "absorb" || outcome.steps.length === 0)
      return { primitives: [], contacts: [], events: [] };
    const last: number = at + outcome.steps.length * inputs.period;
    if (last > total + 1e-9)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "at",
        value: props.at,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: total - outcome.steps.length * inputs.period,
          unit: "seconds",
        },
        reason: `${outcome.steps.length} capture steps take ${(outcome.steps.length * inputs.period).toFixed(3)} s after the push, past the act's end`,
        fix: "push earlier or lengthen the act",
      });

    // Each foot's schedule: where it stands, and its swings in time order.
    const start: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> =
      {
        left: { ankle: feet.left.ankle, rotation: feet.left.rotation },
        right: { ankle: feet.right.ankle, rotation: feet.right.rotation },
      };
    const swings: Record<AutoMovieHumanSide, ISwing[]> = { left: [], right: [] };
    const current: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> =
      { ...start };
    const sole = (side: AutoMovieHumanSide): IAutoMovieVector3 =>
      humanFootOffset(body, side, "sole");
    const nearer = (point: IAutoMovieVector3): AutoMovieHumanSide =>
      horizontal(current.left.ankle, point) <=
      horizontal(current.right.ankle, point)
        ? "left"
        : "right";
    let side: AutoMovieHumanSide = nearer(outcome.steps[0]!);
    const events: IAutoMovieMotionEvent[] = [];
    outcome.steps.forEach((landing: IAutoMovieVector3, index: number): void => {
      const rotation = current[side].rotation;
      const target: IAutoMovieMotionHumanFoot.IPlacement = {
        ankle: AutoMovieEngineVector3.subtract(
          { x: landing.x, y: floor, z: landing.z },
          AutoMovieEngineQuaternion.rotateVector(rotation, sole(side)),
        ),
        rotation,
      };
      const lift: number = at + index * inputs.period;
      swings[side].push({
        from: lift,
        to: lift + inputs.period,
        departure: current[side],
        arrival: target,
      });
      current[side] = target;
      events.push({
        name: `capture${index + 1}`,
        share: (lift + inputs.period) / total,
      });
      side = side === "left" ? "right" : "left";
    });

    const placement = (
      foot: AutoMovieHumanSide,
      seconds: number,
    ): IAutoMovieMotionHumanFoot.IPlacement => {
      let held: IAutoMovieMotionHumanFoot.IPlacement = start[foot];
      for (const swing of swings[foot]) {
        if (seconds < swing.from) return held;
        if (seconds < swing.to)
          return humanLegArc(
            swing.departure,
            swing.arrival,
            inputs.clearance,
            AutoMovieMotionHumanPhases.progress({
              value: seconds,
              from: swing.from,
              to: swing.to,
            }),
          );
        held = swing.arrival;
      }
      return held;
    };
    const airborne = (foot: AutoMovieHumanSide, seconds: number): boolean =>
      swings[foot].some(
        (swing: ISwing): boolean => seconds > swing.from && seconds < swing.to,
      );
    const middle = (seconds: number): IAutoMovieVector3 =>
      AutoMovieEngineVector3.lerp(
        placement("left", seconds).ankle,
        placement("right", seconds).ankle,
        0.5,
      );
    const origin: IAutoMovieVector3 = middle(at);
    const root: IAutoMovieVector3 = context.entry.posture.root;

    const legs: IAutoMovieMotionHumanPrimitive[] = (
      ["left", "right"] as const
    )
      .filter((foot: AutoMovieHumanSide): boolean => swings[foot].length > 0)
      .map(
        (foot: AutoMovieHumanSide): IAutoMovieMotionHumanPrimitive => ({
          ...AutoMovieMotionHumanLeg.place({
            body,
            side: foot,
            from: swings[foot][0]!.from,
            to: total,
            placement: (_: IAutoMovieMotionHumanPosture, seconds: number) =>
              placement(foot, seconds),
            planted: (seconds: number): boolean => !airborne(foot, seconds),
          }),
          reads: ["root", `${foot}Leg`],
        }),
      );
    return {
      primitives: [
        {
          channels: ["root"],
          from: at,
          to: total,
          write: (
            posture: IAutoMovieMotionHumanPosture,
            seconds: number,
          ): IAutoMovieMotionHumanPosture => {
            const moved: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
              middle(seconds),
              origin,
            );
            return {
              ...posture,
              root: { x: root.x + moved.x, y: root.y, z: root.z + moved.z },
            };
          },
        },
        ...legs,
      ],
      contacts: (["left", "right"] as const).flatMap(
        (foot: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow[] =>
          plants(foot, swings[foot], total),
      ),
      events,
    };
  }
}

/*
 * The channels a walk to a root frame writes.
 */
const CHANNELS: readonly ["root", "leftLeg", "rightLeg"] = [
  "root",
  "leftLeg",
  "rightLeg",
];

/*
 * One swing of a foot between two placements, seconds since the act's start.
 */
interface ISwing {
  from: number;
  to: number;
  departure: IAutoMovieMotionHumanFoot.IPlacement;
  arrival: IAutoMovieMotionHumanFoot.IPlacement;
}

/*
 * Horizontal distance between two points, metres.
 */
function horizontal(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

/*
 * A foot's plant windows between its swings, shares of the act.
 */
function plants(
  side: AutoMovieHumanSide,
  swings: readonly ISwing[],
  total: number,
): IAutoMovieMotionHumanContactWindow[] {
  const windows: IAutoMovieMotionHumanContactWindow[] = [];
  let open: number = 0;
  for (const swing of swings) {
    if (swing.from > open)
      windows.push(window(side, open / total, swing.from / total));
    open = swing.to;
  }
  if (open < total) windows.push(window(side, open / total, 1));
  return windows;
}

function window(
  side: AutoMovieHumanSide,
  from: number,
  to: number,
): IAutoMovieMotionHumanContactWindow {
  return {
    part: `${side}Foot`,
    kind: "plant",
    support: { kind: "ground" },
    from,
    to,
  };
}

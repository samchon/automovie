import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieAffordance,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanToolWork,
  IAutoMovieMotionHumanUseTool,
  IAutoMovieMotionManner,
  IAutoMovieQuaternion,
  IAutoMovieRandom,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanBendTrunk } from "../internal/prepareHumanBendTrunk";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { motionHumanTiming } from "../../compose/internal/motionHumanTiming";
import { motionManner } from "../../compose/internal/motionManner";
import { humanGripFingers } from "../internal/humanGripFingers";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { placeHumanHandSurface } from "../../posture/internal/placeHumanHandSurface";
import { poseBones } from "../../posture/internal/poseBones";
import { HumanSkill } from "../../skill/internal/HumanSkill";
import { HumanToolTurn } from "../../tasks/internal/HumanToolTurn";
import { HumanToolWork } from "../../tasks/internal/HumanToolWork";
import { prepareToolPlayback } from "../../tasks/internal/prepareToolPlayback";
import { useToolClock } from "../../tasks/internal/useToolClock";
import { useToolCycle } from "../../tasks/internal/useToolCycle";
import { useToolPose } from "../../tasks/internal/useToolPose";
import { useToolTarget } from "../../tasks/internal/useToolTarget";
import { humanArmMoveMove } from "../internal/AutoMovieMotionHumanArmMove";
import { humanArmTargetOrigin } from "../internal/humanArmTargetOrigin";
import { humanArmTargetPoint } from "../internal/humanArmTargetPoint";
import { toolWorkPhase } from "./toolWorkPhase";
import { humanHeldGrip } from "../internal/humanHeldGrip";
import { humanHeldHold } from "../internal/humanHeldHold";
import { humanHeldPoint } from "../internal/humanHeldPoint";
import { prepareHumanHandAlignment } from "../../posture/internal/alignHumanHandSurface";
import { humanFramePoint } from "../../posture/internal/humanFramePoint";
import type { IAutoMovieMotionHumanHand } from "@automovie/interface";
import type { HumanHandAxis } from "../../posture/internal/HumanHandAxis";
import type { IToolWork } from "./IToolWork";
import { TOOL_AMPLITUDE_NOVICE } from "./TOOL_AMPLITUDE_NOVICE";
import { TOOL_AMPLITUDE_ELITE } from "./TOOL_AMPLITUDE_ELITE";

/* Prepare a held tool's measured reach, recurring work and return once. */
export function motionHumanToolCycles(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanUseTool.IParams>,
): IAutoMovieMotionHumanUseTool.IPlan {
  const body: IAutoMovieMotionHumanBody = context.body;
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const kind: IAutoMovieMotionHumanToolWork.Kind = context.params.tool;
  const subject: string = context.params.prop;
  const side: AutoMovieHumanSide =
    context.params.hand ??
    (context.entry.holds.left === subject &&
    context.entry.holds.right !== subject
      ? "left"
      : "right");
  // Four cycles when the author names none, the contract's default
  // (`IAutoMovieMotionHumanUseTool.IParams.cycles`).
  const cycles: number = AutoMovieMotionHumanRefusal.Bound.whole("count", context.params.count ?? 4);
  const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
    context,
    context.params.manner,
  );
  const yaw: number = context.entry.posture.yaw;
  function axes(v: IAutoMovieVector3): IAutoMovieVector3 {
    return humanFramePoint({ origin: { x: 0, y: 0, z: 0 }, yaw }, v);
  }
  const forward: IAutoMovieVector3 = axes({ x: 0, y: 0, z: 1 });
  const left: IAutoMovieVector3 = axes({ x: 1, y: 0, z: 0 });
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const down: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  const inward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    left,
    side === "left" ? -1 : 1,
  );

  // The held tool: its working point and its line in the hand's frame.
  const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
    context,
    side,
    subject,
  );
  const face: IPlanFace = humanHeldPoint(held, "face");
  const reach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    face.point,
    humanHeldPoint(held, "grip").point,
  );
  const length: number = AutoMovieEngineVector3.length(reach);

  // A face no farther from the grip than the closed hand's own half
  // thickness, bounded by the wrist's radius, lies inside the fist and
  // gives the tool no line to lay on the work.
  if (length <= m.forearmRadius)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: subject,
      reason: `${subject}'s face lies ${(length * 1000).toFixed(1)} mm from its grip, inside the hand that holds it (${(m.forearmRadius * 1000).toFixed(0)} mm)`,
      fix: "hold a tool whose working face stands off its grip, as createTool's do",
    });
  const line: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    reach,
    1 / length,
  );
  const work: HumanToolWork.IWork = HumanToolWork(context, {
    kind,
    on: context.params.on,
    forward,
    length,
  });
  const on: IAutoMovieVector3 = work.on;
  const gripOffset: IAutoMovieVector3 = HumanHand.offset(
    body,
    side,
    "grip",
    "relaxed",
  ).point;
  const contact: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    gripOffset,
    face.point,
  );

  // The working pose: the hand turned the least that lays the tool's line
  // on the work's, with a hammer's face and a saw's teeth turned down. A
  // face direction within about 18 degrees of the line (|cos| >= 0.95)
  // names no side to turn down, so the palm keys the turn instead.
  const keyed: boolean =
    (kind === "hammer" || kind === "saw") &&
    Math.abs(AutoMovieEngineVector3.dot(face.direction, line)) < 0.95;
  const align: (
  world: Pick<
    IAutoMovieMotionHumanHand.IFrame,
    HumanHandAxis
  >,
) => IAutoMovieQuaternion =
    prepareHumanHandAlignment({
      normal: line,
      forward: keyed ? face.direction : PALM,
    });
  function posed(axis: IAutoMovieVector3): IToolWork {
    const rotation: IAutoMovieQuaternion = align({
      normal: axis,
      forward: keyed ? down : inward,
    });
    return {
      axis,
      grip: AutoMovieEngineVector3.subtract(
        on,
        AutoMovieEngineQuaternion.rotateVector(rotation, face.point),
      ),
      rotation,
    };
  }
  const arm: useToolTarget.IPrepared["arm"] = {
    body,
    posture: context.entry.posture,
    trunk: prepareHumanBendTrunk(body, context.entry.posture),
    side,
  };
  function strain(pose: IToolWork): number {
    const goal: IAutoMovieMotionHumanBend.ISolve = {
      ...arm,
      point: placeHumanHandSurface(gripOffset, pose.grip, pose.rotation).point,
      rotation: pose.rotation,
      fallback: "hang",
    };
    return AutoMovieMotionHumanBend.strain(
      goal,
      AutoMovieMotionHumanBend.solve(goal),
    );
  }
  const pose: IToolWork = useToolPose({
    kind,
    posed,
    forward,
    down,
    up,
    strain,
  });

  // The clock: reach, the cycles, return.
  const origin: IAutoMovieMotionHumanArmTarget.IOrigin =
    humanArmTargetOrigin(
      body,
      poseBones(
        body,
        context.entry.pose,
        new Set<AutoMovieHumanoidBone>([`${side}Hand`]),
      ),
      { origin: context.entry.posture.root, yaw },
      side,
      "grip",
    );
  // The reach brings the tool's face onto the work: aimed at the face's
  // own width where the tool declares one, else the timing law's rule for
  // a target of no measured width (`motionHumanTiming`).
  const travel: number = motionHumanTiming(
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(
        pose.grip,
        humanArmTargetPoint(context.entry.posture, origin),
      ),
    ),
    {
      solid: true,
      width: context
        .prop(subject)
        .prop.affordances?.find(
          (a: IAutoMovieAffordance): boolean => a.id === "face",
        )?.width,
    },
  );
  const clock: IAutoMovieMotionClock = useToolClock({
    kind,
    work,
    travel,
    cycles,
    modifiers,
  });
  const duration: number = clock.duration;
  const ready: number = clock.at("ready");
  const recover: number = clock.at("recover");
  const strokePeriod: number = (recover - ready) / cycles;
  const phaseAt: (seconds: number) => number = toolWorkPhase(
    ready,
    recover,
    strokePeriod,
    0.5,
  );

  // The turning works: a hammer's head rises about the wrist, the axis
  // across the body; a screwdriver turns about its own line through the
  // work point.
  const turn:
    | ((degrees: number) => Pick<IToolWork, useToolCycle.PlanTurn>)
    | undefined =
    kind === "hammer"
      ? HumanToolTurn(
          pose,
          left,
          placeHumanHandSurface(gripOffset, pose.grip, pose.rotation).point,
        )
      : kind === "screwdriver"
        ? HumanToolTurn(pose, forward, on)
        : undefined;

  // The hand at a phase of the work, 0 at a contact and periodic in 1.
  const cycle: (
    phase: number,
    amplitude?: number,
  ) => Pick<IToolWork, useToolCycle.PlanCycle> = useToolCycle({
    kind,
    turn,
    pose,
    m,
    work,
    forward,
    left,
  });
  const edge: ReturnType<typeof cycle> = cycle(0.5);
  // Experts vary a tool stroke's amplitude less than novices (Bril et al.
  // 2010, J Exp Psychol Hum Percept Perform 36:825). Each interior stroke
  // edge draws its own scale from the performer's path skill on its own
  // stream, and the scale eases between edges, so every contact instant,
  // the contact site and the work's duration stay as the clock set them.
  // The ends of the work keep scale 1, where the hand meets the reach and
  // the recovery. The coefficients of variation are provisional.
  const spread: number = HumanSkill.quantity(
    context.skill,
    "path",
    TOOL_AMPLITUDE_NOVICE,
    TOOL_AMPLITUDE_ELITE,
  );
  const draws: IAutoMovieRandom = context.random("toolAmplitude");
  const edges: number[] = Array.from(
    { length: cycles + 1 },
    (_: unknown, k: number): number =>
      k === 0 || k === cycles
        ? 1
        : 1 + spread * HumanSkill.normal(draws, 2 * k),
  );
  function amplitude(seconds: number): number {
    const u: number = Math.min(
      cycles,
      Math.max(0, (seconds - ready) / strokePeriod),
    );
    const k: number = Math.min(cycles - 1, Math.floor(u));
    const s: number = u - k;
    return edges[k]! + (edges[k + 1]! - edges[k]!) * s * s * (3 - 2 * s);
  }
  /*
   * The complete grip goal on the target-side frame.
   */
  const target: (
    posture: IAutoMovieMotionHumanPosture,
    seconds: number,
  ) => IAutoMovieMotionHumanArmTarget.ITarget = useToolTarget({
    cycle,
    amplitude,
    ready,
    recover,
    edge,
    phaseAt,
    arm,
    gripOffset,
  });
  const hand: IAutoMovieMotionHumanArmTarget.Frame = (posture, seconds) =>
    target(posture, seconds);

  const base: IAutoMovieMotionHumanActionPlan = humanBaseUnder(
    context,
    duration,
  );
  /*
   * Compose the unchanged transport around a current or prepared target
   * reader.
   */
  function compose(
    frame: IAutoMovieMotionHumanArmTarget.Frame,
  ): IAutoMovieMotionHumanActionPlan {
    return composeMotionHumanAction({
      base,
      clock,
      contact: "contact1",
      primitives: [
        humanArmMoveMove({
          body,
          side,
          from: 0,
          to: duration,
          origin,
          target: frame,
          weight: (seconds: number): number =>
            clock.progress("reaching", "ready", seconds) -
            clock.progress("recover", "end", seconds),
        }),
      ],
    });
  }
  const composed: IAutoMovieMotionHumanActionPlan = compose(hand);
  // The fingers stay closed on the tool as the grip left them.
  const fingers: IAutoMovieMotionHumanPosture["joints"] = humanGripFingers(
    context.entry.pose,
    side,
  );
  const limb: AutoMovieHumanLimb = `${side}Arm`;
  /*
   * Keep the acquired fingers and the rigid contact on the transported hand.
   */
  function finish(
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture {
    return {
      ...posture,
      joints: { ...posture.joints, ...fingers },
      limbs: {
        ...posture.limbs,
        [limb]: { ...posture.limbs[limb]!, contact: { ...contact } },
      },
    };
  }
  const plan: IAutoMovieMotionHumanUseTool.IPlan = {
    ...composed,
    contacts: [...composed.contacts, humanHeldGrip(held)],
    holds: [humanHeldHold(context, held)],
    wields: { prop: subject, side, tip: "face" },
    posture: (
      seconds: number,
      _channels?: readonly AutoMovieMotionHumanChannel[],
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture => {
      // The task acts at the held face. Re-aim that existing rigid contact
      // when the wrist cannot attain the asked tool attitude.
      return finish(
        composed.posture(seconds, undefined, projection),
      );
    },
    tool: { offset: face.point, on, kind },
    offers: {
      family: "useTool",
      tool: { offset: face.point, on, kind },
    },
  };

  if (context.carrier === undefined) {
    // The placed face certificate covers the round, fixed-angle stir.
    // A hammer changes its working angle at impact, a driver needs its
    // axial roll and a saw puts its teeth along a line. Those tools keep
    // their orientation-dependent re-aim and share the fixed bend setup.
    prepareToolPlayback({
      plan,
      body,
      side,
      entry: context.entry.posture,
      base: base.posture,
      clock,
      fingers,
      ready,
      recover,
      target,
      compose,
      finish,
      ...(kind === "stir"
        ? {
            work: {
              contact,
              speed: (2 * Math.PI * work.radius) / strokePeriod,
              face: (seconds: number): IAutoMovieVector3 => {
                const at: ReturnType<typeof cycle> =
                  seconds <= ready || seconds >= recover
                    ? edge
                    : cycle(phaseAt(seconds));
                return AutoMovieEngineVector3.add(
                  at.grip,
                  AutoMovieEngineQuaternion.rotateVector(
                    at.rotation,
                    face.point,
                  ),
                );
              },
            },
          }
        : {}),
    });
  }
  return plan;
}

/*
 * The hand's palm in its own rest axes, the direction `HumanHand.rotation`
 * turns onto the asked palm.
 */
const PALM: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };

interface IPlanFace { point: IAutoMovieVector3; direction: IAutoMovieVector3 }

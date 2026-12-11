import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieArchetypeError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanStageProp,
  IAutoMovieMotionHumanStrikingAdvance,
  IAutoMovieMotionHumanStrikingBlade,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanDominance } from "../../../authoring/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import type { IHumanPlan } from "../../action-preparation/IHumanPlan";
import { planHumanAction } from "../../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../action-preparation/prepareHumanPlan";
import { motionHumanHeld } from "../../compose/motionHumanHeld";
import { prepareHumanHeldPoint } from "../../held-prop/prepareHumanHeldPoint";
import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";
import { motionClockPhrase } from "../../staged-motion/partner-sequences/motionClockPhrase";
import { planStrikingBlade } from "../../striking-blade/planStrikingBlade";
import { prepareStrikingBladeShoulder } from "../../striking-blade/prepareStrikingBladeShoulder";
import { prepareStrikingHeldHandOffset } from "../../striking-held/prepareStrikingHeldHandOffset";
import { readStrikingHeldEdgeDirection } from "../../striking-held/readStrikingHeldEdgeDirection";
import { readStrikingHeldFrame } from "../../striking-held/readStrikingHeldFrame";
import { readStrikingHeldInterrupts } from "../../striking-held/readStrikingHeldInterrupts";
import {
  humanStagePropBeat,
  type IHumanStagePropBeatBeat,
  type IHumanStagePropBeatPose,
  type IHumanStagePropBeatVector,
} from "./humanStagePropBeat";
import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import { readHumanObjectArticulation } from "../../object-articulation/readHumanObjectArticulation";

/**
 * A held digital prop display law. `stroke` is the authored screen beat,
 * available to another performance chain as a synchronization anchor. The
 * existing body and arm planners own support and grip fitting.
 */
export function HumanStageProp(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStageProp>,
): IAutoMovieMotionHumanPrepared {
  const { wields: _wields, ...motion }: IHumanPlan = planHumanAction(
    plan(context),
    context,
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "beat", length: motion.end, fixed: true, event: false }],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    interrupts: readStrikingHeldInterrupts("stroke"),
    phases,
    base: prepareHumanPlan(motion),
    parts: [],
  });
}

/**
 * Plan the beat in the entry performer's frame and keep the registered grip.
 * @param context Entry body, held digital prop and authored beat.
 * @returns A fitted kinematic action with the `stroke` editing cue.
 */
function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStageProp>,
): IAutoMovieMotionHumanActionPlan {
  const params: IAutoMovieMotionHumanStageProp = context.params;
  const beat: IHumanStagePropBeatBeat = humanStagePropBeat(params.beat);
  const hand: AutoMovieHumanSide = AutoMovieMotionHumanDominance.hand(
    context,
    params.hand,
  );
  const other: AutoMovieHumanSide = hand === "left" ? "right" : "left";
  const duration: number = params.duration ?? beat.duration;
  if (duration <= 0)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "duration",
      value: duration,
      reason: "the stage beat needs a positive duration",
      fix: "give it a positive duration in seconds",
    });
  const at: IAutoMovieVector3 | undefined = params.at;
  const clock: ReturnType<typeof motionClockPhrase> = motionClockPhrase({
    prepare: 0.19 * duration,
    attack: 0.57 * duration,
    hold: 0.06 * duration,
    retract: 0.18 * duration,
  });
  const mark: string = params.mark ?? beat.mark;
  const held: IAutoMovieMotionHumanHeld.IHeld = heldAtStroke(
    context,
    hand,
    mark,
    clock.time("stroke"),
  );
  const read: IAutoMovieMotionHumanStrikingHeld.ITool = readStrikingHeldFrame(
    held,
    { tip: mark },
  );
  const marker: IAutoMovieAffordance = held.affordances.find(
    (site: IAutoMovieAffordance): boolean => site.id === mark,
  )!;
  const gripToMark: IAutoMovieMotionHumanHeld.IPointResult =
    prepareHumanHeldPoint(held)(mark);
  const roll: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.multiply(
      held.frame.rotation,
      marker.frame.rotation,
    ),
    AutoMovieEngineVector3.create(1, 0, 0),
  );
  const tool: IAutoMovieMotionHumanStrikingHeld.ITool = {
    ...read,
    axis: gripToMark.direction,
    edge: readStrikingHeldEdgeDirection(gripToMark.direction, roll),
    rolls: false,
  };

  const support: IAutoMovieMotionHumanStrikingBlade.ISupport | null =
    supportGrip(context, held, tool, other);
  const yaw: number = context.entry.posture.yaw;
  const sign: number = hand === "left" ? 1 : -1;
  const origin: IAutoMovieVector3 = AutoMovieEngineVector3.create(0, 0, 0);
  const framed: ReturnType<typeof prepareHumanFramePoint> =
    prepareHumanFramePoint({ origin, yaw });
  function world([x, y, z]: IHumanStagePropBeatVector): IAutoMovieVector3 {
    return framed(AutoMovieEngineVector3.create(sign * x, y, z));
  }
  const line: IAutoMovieVector3 = world([0, 0, 1]);
  const advance: IAutoMovieMotionHumanStrikingAdvance.Advance =
    at === undefined ? beat.advance : "none";
  const shoulder: IAutoMovieVector3 = prepareStrikingBladeShoulder(
    context,
    hand,
    advance,
    line,
  );
  const arm: number =
    context.body.measure.upperArm + context.body.measure.forearm;
  const supported: IAutoMovieVector3 | undefined =
    support === null ? undefined : supportPoint(tool, support);
  const handAt: ReturnType<typeof prepareStrikingHeldHandOffset> =
    prepareStrikingHeldHandOffset(tool, 0);
  const staged: IAutoMovieMotionHumanActionPlan = planStrikingBlade(context, {
    tool,
    clock,
    support,
    advance,
    line,
    stay: false,
    stop: 1,
    back: 0,
    turn: sign * beat.turn,
    path: (ratio: number): IAutoMovieMotionHumanStrikingHeld.IHandFrame => {
      const u: number = Math.min(1, Math.max(0, ratio));
      const pose: IHumanStagePropBeatPose = beat.sample(u);
      const grip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        shoulder,
        AutoMovieEngineVector3.scale(world(pose.grip), arm),
      );
      const frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
        handAt(world(pose.axis), world(pose.roll))(origin);
      // A two-handed prop turns about the middle of its hands: the authored
      // grip is that middle, so the support site never sweeps a full grip
      // spacing around the leading hand, out of the other arm's reach.
      const centred: IAutoMovieVector3 =
        supported === undefined
          ? grip
          : AutoMovieEngineVector3.subtract(
              grip,
              AutoMovieEngineVector3.scale(
                AutoMovieEngineQuaternion.rotateVector(
                  frame.rotation,
                  supported,
                ),
                0.5,
              ),
            );
      if (at === undefined) return { point: centred, rotation: frame.rotation };
      const markGrip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        at,
        frame.point,
      );
      return {
        point: AutoMovieEngineVector3.prepareLerp(centred, markGrip)(u * u),
        rotation: frame.rotation,
      };
    },
  });
  const { contact: _contact, wields: _wields, ...visual } = staged;
  return visual;
}

/**
 * The support site from the leading grip in the hand's frame, expanded from its
 * offset in the tool's axis-edge basis.
 * @param tool The held tool and its axes.
 * @param support The support handle's offset.
 * @returns The support site from the grip socket, metres, in the hand bone's
 * axes.
 */
function supportPoint(
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  support: IAutoMovieMotionHumanStrikingBlade.ISupport,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(tool.axis, support.offset.x),
      AutoMovieEngineVector3.scale(tool.edge, support.offset.y),
    ),
    AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.cross(tool.axis, tool.edge),
      support.offset.z,
    ),
  );
}

/**
 * Keep the registered hold and read articulated model sites at the authored
 * stroke accent.
 */
function heldAtStroke(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStageProp>,
  hand: AutoMovieHumanSide,
  mark: string,
  stroke: number,
): IAutoMovieMotionHumanHeld.IHeld {
  const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
    context,
    hand,
    context.params.prop,
  );
  if (
    !held.affordances.some(
      (site: IAutoMovieAffordance): boolean =>
        site.rides !== undefined &&
        (site.id === mark || site.id === context.params.support),
    )
  )
    return held;
  const reader: ReturnType<typeof context.prop> = context.prop(held.prop);
  if (reader.prop.articulate === undefined) return held;
  const time: number = context.offset + stroke;
  const posed: IAutoMovieMotionHumanProp.ArticulationResult =
    readHumanObjectArticulation(reader.prop, reader.state?.(time) ?? {});
  const findings: readonly IAutoMovieArchetypeError[] =
    (posed.success ? posed.warnings : posed.errors) ?? [];
  for (const source of findings)
    context.notice?.(toHumanMotionError({
      kind: "affordance",
      axis: source.path,
      value: source.value,
      feasible: source.feasible,
      reason: source.reason,
      fix: source.fix,
      source,
    }, source.location?.filmTime ?? time, source.location?.point, source.severity));
  return { ...held, affordances: posed.value.affordances };
}

/**
 * Resolve a named second grip in the same held frame the primary hand uses.
 */
function supportGrip(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStageProp>,
  held: IAutoMovieMotionHumanHeld.IHeld,
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  other: AutoMovieHumanSide,
): IAutoMovieMotionHumanStrikingBlade.ISupport | null {
  const site: string | undefined = context.params.support;
  if (context.entry.holds[other] !== held.prop) {
    if (site === undefined) return null;
    throw createHumanMotionAbort({
      kind: "affordance",
      axis: "support",
      value: site,
      reason: "the support hand does not hold this stage prop",
      fix: "take the named grip with the support hand before the beat",
    });
  }
  if (site === undefined)
    throw createHumanMotionAbort({
      kind: "affordance",
      axis: "support",
      value: other,
      reason: "both hands hold the prop but no support site is declared",
      fix: "name the support hand's grip on the stage prop",
    });
  const point: IAutoMovieVector3 = prepareHumanHeldPoint(held)(site).point;
  return {
    offset: {
      x: AutoMovieEngineVector3.dot(point, tool.axis),
      y: AutoMovieEngineVector3.dot(point, tool.edge),
      z: AutoMovieEngineVector3.dot(
        point,
        AutoMovieEngineVector3.cross(tool.axis, tool.edge),
      ),
    },
    handle: "axis",
  };
}

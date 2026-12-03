import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionBrachiation,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBaseClimbHands,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { trajectoryArmGoal } from "../../compose/internal/trajectoryArmGoal";
import { prepareHangHands } from "../../compose/locomotion/hangHands";
import type { IHumanPlan } from "../../compose/prepared/IHumanPlan";
import { planHumanAction } from "../../compose/prepared/planHumanAction";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanObject } from "../../perform/AutoMovieMotionHumanObject";
import { HumanHand } from "../../posture/internal/HumanHand";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { AutoMovieMotionHumanEntry } from "../AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFrame } from "../AutoMovieMotionHumanFrame";
import { prepareHumanBeneath } from "./prepareHumanBeneath";
import { readHumanFrameProp } from "./readHumanFrameProp";

interface IHandhold {
  subject: string;
  site: string;
  frame: IAutoMovieRigidTransform;
}

interface IShift {
  bearing: AutoMovieHumanSide;
  fixed: IAutoMovieHumanLimbGoal;
  move: (t: number) => IAutoMovieHumanLimbGoal;
}

/**
 * Prepare continuous support transfers on stationary named overhead holds.
 *
 * The centre follows the displacement of the point-mass pendulum in Bertram
 * et al. (1999), Fig. 1A, doi:10.1242/jeb.202.19.2609. The engine owns its
 * clock and zero-velocity joins. The human arm planner fits the fixed grip and
 * the other hand's minimum-jerk reach together before the plan is sampled.
 */
export function prepareBaseHandsCourse(
  context: IAutoMovieMotionHumanActionContext,
  route: IAutoMovieMotionHumanBaseClimbHands,
  horizon?: number,
): IHumanPlan {
  AutoMovieMotionHumanEntry.base(context, ["hanging"]);
  if (route.holds.length < 2)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter", axis: "route.holds", value: route.holds.length,
      reason: "a hand-over-hand course requires at least two holds",
      fix: "give the first grip and at least one next hold",
    });
  const readers: Map<string, IAutoMovieMotionHumanPropReader> = new Map();
  const holds: readonly IHandhold[] = route.holds.map(
    (target, i): IHandhold => bindHold(context, readers, target, i),
  );
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const pose: IAutoMovieMotionHumanPosture = prepareHumanBeneath(context)(0);
  const bones: IAutoMovieResolvedBones = preparePoseBones(body)(entry.pose);
  const handhold: IHandhold = holds[0]!;
  const first: AutoMovieHumanSide = firstHand(context, handhold);
  const spare: AutoMovieHumanSide = first === "left" ? "right" : "left";
  AutoMovieMotionHumanEntry.free(context, { side: spare, axis: "hands" });
  const initial: Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal> = {
    left: entryGoal("left"),
    right: entryGoal("right"),
  };
  const entered: IAutoMovieVector3 = AutoMovieMotionHumanObject.prepareGrip(body, {
    side: first,
  })(bones).position;
  const miss: number = AutoMovieEngineVector3.distance(entered, handhold.frame.position);
  if (miss > AutoMovieEngineFilmTolerance.SITE)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach", axis: "route.holds[0]", value: miss,
      feasible: { kind: "range", minimum: 0, maximum: AutoMovieEngineFilmTolerance.SITE, unit: "m" },
      reason: "the displayed entry grip does not meet the first hold",
      fix: "enter with the first bar held at its named site",
    });

  const mass: ReturnType<typeof AutoMovieEngineKinematics.prepareAutoMovieMassModel> =
    AutoMovieEngineKinematics.prepareAutoMovieMassModel(body.massModel);
  const { centre }: ReturnType<typeof mass.pose> = mass.pose(bones);
  const drop: number = handhold.frame.position.y - centre.y;
  const next: IAutoMovieVector3 = holds[1]!.frame.position;
  const halfSpan: number = Math.hypot(
    next.x - handhold.frame.position.x,
    next.z - handhold.frame.position.z,
  ) / 2;
  const prepared: ReturnType<typeof AutoMovieEngineMotionBrachiation.prepare> =
    AutoMovieEngineMotionBrachiation.prepare({
      holds: holds.map(({ frame }): IAutoMovieVector3 => frame.position),
      mode: "continuous",
      arm: Math.hypot(drop, halfSpan),
      angle: Math.atan2(halfSpan, drop) / AutoMovieEngineQuaternion.DEG2RAD,
    });
  if (!prepared.success)
    throw new AutoMovieMotionHumanRefusal({
      kind: prepared.type === "mode" || prepared.type === "reach" ? "reach" : "affordance",
      axis: prepared.axis.startsWith("holds") ? `route.${prepared.axis}` : "route.holds",
      value: prepared.value,
      ...(prepared.feasible === null ? {} : { feasible: { ...prepared.feasible, kind: "range" } }),
      reason: "the course cannot sustain a continuous pendulum transfer",
      fix: prepared.fix,
    });
  const clock: AutoMovieEngineMotionBrachiation.IPlan = prepared.value;
  for (const [subject, reader] of readers) admitStationary(context, subject, reader, horizon ?? clock.end);

  const setHand: ReturnType<typeof prepareHangHands> = prepareHangHands(body);
  const grips: readonly IAutoMovieHumanLimbGoal[] = holds.map(({ frame }, i): IAutoMovieHumanLimbGoal => {
    if (i === 0) return initial[first];
    const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(frame.rotation, UP);
    const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(frame.rotation, ACROSS);
    return { ...setHand(normal, along)(side(i))(pose, frame.position), planted: true, reach: "exact" };
  });
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const windows: readonly AutoMovieEngineMotionBrachiation.IHold[] = clock.holds.slice(0, -1);
  const shifts: readonly IShift[] = windows.map(({ hold, start, end }): IShift => {
    const from: IAutoMovieHumanLimbGoal = hold === 0 ? initial[spare] : grips[hold - 1]!;
    const into: IAutoMovieHumanLimbGoal = grips[hold + 1]!;
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(into.point, from.point);
    const bend: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(into.bend, from.bend);
    const rotation: (u: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareSlerp(from.rotation!, into.rotation!);
    const rate: number = 1 / (end - start);
    return {
      bearing: side(hold),
      fixed: grips[hold]!,
      move(t): IAutoMovieHumanLimbGoal {
        const u: number = share((t - start) * rate);
        return {
          ...into,
          planted: false,
          point: AutoMovieEngineVector3.add(from.point, AutoMovieEngineVector3.scale(point, u)),
          bend: AutoMovieEngineVector3.add(from.bend, AutoMovieEngineVector3.scale(bend, u)),
          rotation: rotation(u),
        };
      },
    };
  });
  const segment: (t: number) => number = AutoMovieEngineKeyframeSearch.prepareSegment(
    clock.holds.length,
    (i: number): number => clock.holds[i]!.start,
    "next",
  );
  const opening: IAutoMovieVector3 = clock.at(0).transform.position;
  const swings: boolean = route.body !== "still";
  const contacts: IAutoMovieMotionHumanContactWindow[] = clock.holds.map(
    ({ hold, start, end }): IAutoMovieMotionHumanContactWindow => ({
      part: `${side(hold)}Hand`,
      kind: "grip",
      start: start / clock.end,
      end: Math.min(clock.end, end) / clock.end,
      support: {
        kind: "prop", subject: holds[hold]!.subject, point: holds[hold]!.site, carries: false,
      },
    }),
  );
  const plan: IAutoMovieMotionHumanActionPlan = {
    end: clock.end,
    base: { kind: "hanging" },
    hands: ["left", "right"],
    contacts,
    events: clock.instants.slice(1).map(
      ({ label, time }): IAutoMovieMotionEvent => ({ name: label, time }),
    ),
    posture(t): IAutoMovieMotionHumanPosture {
      const { position }: IAutoMovieRigidTransform = clock.at(t).transform;
      const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(position, opening);
      const terminal: boolean = t >= clock.end;
      const shift: IShift = shifts[segment(t)]!;
      const moving: IAutoMovieHumanLimbGoal = terminal ? grips.at(-1)! : shift.move(t);
      const fixed: IAutoMovieHumanLimbGoal = terminal ? { ...shift.fixed, planted: false } : shift.fixed;
      return {
        ...pose,
        root: AutoMovieEngineVector3.add(pose.root, swings ? delta : { ...delta, y: 0 }),
        limbs: shift.bearing === "left"
          ? { leftArm: fixed, rightArm: moving }
          : { rightArm: fixed, leftArm: moving },
      };
    },
  };
  return planHumanAction(trajectoryArmGoal({
    context,
    plan,
    side: first,
    with: [{ side: spare }],
    span: { start: 0, ready: 0, relax: clock.end, end: clock.end },
  }), { settled: true });

  function side(i: number): AutoMovieHumanSide {
    return i % 2 === 0 ? first : spare;
  }

  function entryGoal(hand: AutoMovieHumanSide): IAutoMovieHumanLimbGoal {
    const wrist = bones[AutoMovieEngineBoneIndex[`${hand}Hand`]]!;
    return {
      point: wrist.worldPosition,
      rotation: wrist.worldRotation,
      bend: bones[AutoMovieEngineBoneIndex[`${hand}LowerArm`]]!.worldPosition,
      contact: HumanHand.prepareOffset(body, hand, "grip")().point,
      planted: hand === first,
      reach: "exact",
    };
  }
}

/** Bind a named site without treating a moving actor or prop as a fixed rail. */
function bindHold(
  context: IAutoMovieMotionHumanActionContext,
  readers: Map<string, IAutoMovieMotionHumanPropReader>,
  target: IAutoMovieMotionFrameTarget,
  i: number,
): IHandhold {
  if (target.type === "site" && target.entity !== undefined && target.entity !== context.subject) {
    const read: IAutoMovieMotionHumanPropReader | undefined =
      readers.get(target.entity) ?? readHumanFrameProp(context, target.entity);
    if (
      read !== undefined &&
      (read.prepareSite !== undefined || read.prop.points[target.site] !== undefined ||
        read.prop.affordances?.some(({ id }): boolean => id === target.site))
    ) {
      readers.set(target.entity, read);
      return {
        subject: target.entity,
        site: target.site,
        frame: AutoMovieMotionHumanFrame.prepareAt(context, { target })(0),
      };
    }
  }
  throw new AutoMovieMotionHumanRefusal({
    kind: "affordance", axis: `route.holds[${i}]`, value: target,
    reason: "a continuous course bears on a named site on a fixed prop",
    fix: "give a prop and its bar, rope or ledge site",
  });
}

/** Check the props once, for the whole placed hold window. */
function admitStationary(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
  reader: IAutoMovieMotionHumanPropReader,
  end: number,
): void {
  const { motion, point, poseAt, mounted, worn, held, soft, tracks, articulate, hasArticulations } = reader.prop;
  const fixed: boolean = reader.restsThrough?.(context.offset + end) ?? (
    motion === undefined && point === undefined && poseAt === undefined &&
    mounted === undefined && worn === undefined && held === undefined && soft === undefined &&
    tracks === undefined && (articulate === undefined || hasArticulations === false)
  );
  if (fixed) return;
  throw new AutoMovieMotionHumanRefusal({
    kind: "affordance", axis: "route.holds", value: subject,
    reason: "a continuous course needs stationary holds through its end",
    fix: "use a stationary bar or ledge",
  });
}

/** Take the starting side from the entered contact, not from its proximity. */
function firstHand(context: IAutoMovieMotionHumanActionContext, first: IHandhold): AutoMovieHumanSide {
  const { from }: IAutoMovieMotionHumanEntryState = context.entry;
  const windows: readonly IAutoMovieMotionHumanPreparedContact[] = from?.motion.contacts ?? [];
  const at: number = from?.share ?? 0;
  // At a terminal transfer the incoming grip has zero remaining time in the
  // preceding action. It supersedes the grip that released at that boundary.
  const terminalTransfer: boolean = at === 1 && windows.some(
    (contact): boolean => contact.kind === "grip" && contact.start === 1 && contact.end === 1,
  );
  for (const side of ["left", "right"] as const) {
    const held: IAutoMovieMotionHumanEntryState.ISupport | null =
      AutoMovieMotionHumanEntry.support(context, `${side}Hand`);
    if (held !== null && matches(held)) return side;
    if (windows.some((contact): boolean =>
      contact.part === `${side}Hand` && matches(contact) &&
      (terminalTransfer ? contact.start === 1 : contact.start <= at &&
        (at < contact.end || contact.end === 1)),
    )) return side;
  }
  throw new AutoMovieMotionHumanRefusal({
    kind: "base", axis: "route.holds[0]", value: first.site,
    reason: "neither hand enters holding the first site",
    fix: "start hanging from the first hold",
  });

  function matches(held: IAutoMovieMotionHumanEntryState.ISupport): boolean {
    return held.kind === "grip" && held.support.kind === "prop" &&
      held.support.subject === first.subject && held.support.point === first.site;
  }
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const ACROSS: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanOperateInsert,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { humanArmAnglesAngles } from "../../compose/internal/AutoMovieMotionHumanArmAngles";
import { humanArmCarryCarried } from "../../compose/internal/humanArmCarryCarried";
import { humanArmTargetGoal } from "../../compose/internal/humanArmTargetGoal";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { humanGraspHand } from "../../compose/internal/HumanGrasp";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { poseBones } from "../../posture/internal/poseBones";
import { operateInsert } from "./operateInsert";
import type { operateInsertRoute } from "./operateInsertRoute";
import { operateLongInsertTrajectory } from "./operateLongInsertTrajectory";
import { operateLongInsertStaff } from "./operateLongInsertStaff";
import { operateLongInsertStep } from "./operateLongInsertStep";
import { motionClockPhrase } from "../../compose/internal/motionClockPhrase";
import { HUMAN_TIMING_PAUSES } from "../../compose/internal/HUMAN_TIMING_PAUSES";
import { humanTimingAimed } from "../../compose/internal/humanTimingAimed";
import { humanFrameForward } from "../../posture/internal/humanFrameForward";

/*
 * A staff driven down a bore deeper than one grip reaches, `operate`'s
 * long-insert mode: a sponge or a rammer down a gun's bore, as a gun crew's No.
 * 1 slides his hands along the staff and steps in toward the muzzle.
 *
 * The trajectory is `operateLongInsertTrajectory`'s: the carrying hand presents the
 * working point at the mouth, then cycles drive the staff in with both hands,
 * slide the steadying hand and then the carrying hand back along the staff, and
 * step the body along the bore's line where the stance runs out; withdrawn, the
 * same cycles draw it out and the carrying hand returns to the place it took
 * the staff by. Both hands keep their attitude on the staff's line throughout,
 * so each moves only along the bore's axis: the carrying hand's from the
 * insertion's own grip at the presentation (`operateInsert`), the steadying
 * hand's a power grip on the line from its shoulder's side (`humanGraspHand`).
 * The staff is carried by the hand that held it at entry the whole time; as
 * that hand slides along it the staff moves in the hand by the same amount (the
 * grip's in-hand motion, `IAutoMovieMotionHumanContactWindow.inHand`), so it
 * stays still in the world while the other hand steadies it. Each step is the
 * walk law's own plan from the stance it leaves, spliced in with the arms
 * overlaid.
 *
 * A stroke runs at `pace`, a slide in the aimed movement time over its length
 * (McIntosh et al. 2018), a step for its walk. Refused: a staff with no
 * grippable run along its line, a long insertion left in the bore (it would
 * leave the carrying hand off its grip), and whatever the trajectory refuses.
 * Parameter context: The operation's context, its mechanism's depth resolved.
 * Parameter props: The hand, the held staff, the socket and the timing.
 * Returns: The plan.
 * As stated.
 */
export function operateLongInsert(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanOperate.IParams>,
  props: operateLongInsert.IProps,
): IAutoMovieMotionHumanActionPlan {
  const body: IAutoMovieMotionHumanBody = context.body;
  const mechanism: IAutoMovieMotionHumanOperateInsert.IMechanism =
    props.mechanism;
  if (mechanism.withdraw !== true)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "mechanism.withdraw",
      value: false,
      feasible: null,
      reason:
        "a staff driven deeper than one grip reaches is regripped along its length, and left in the bore it would leave the carrying hand off the grip it took",
      fix: "draw it back out (withdraw), or insert no deeper than the grip reaches",
    });
  const A: AutoMovieHumanSide = props.side;
  const B: AutoMovieHumanSide = A === "left" ? "right" : "left";
  const tool: IAutoMovieMotionHumanStrikingHeld.ITool = props.tool;
  const n: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    props.socket.normal,
  );
  const inward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(n, -1);
  function at(depth: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      props.socket.point,
      AutoMovieEngineVector3.scale(n, depth),
    );
  }
  const bones: IAutoMovieResolvedBones = poseBones(body, context.entry.pose);
  const yaw: number = context.entry.posture.yaw;
  const level: IAutoMovieVector3 = { x: inward.x, y: 0, z: inward.z };
  const toward: IAutoMovieVector3 =
    AutoMovieEngineVector3.length(level) > 1e-6
      ? AutoMovieEngineVector3.normalize(level)
      : humanFrameForward(yaw);
  const breadth: number = operateLongInsert.BREADTH * body.measure.hand;
  const run: operateLongInsertStaff.IRun = operateLongInsertStaff(
    context,
    mechanism,
  );
  // The hands' attitudes on the staff's line: the carrying hand's at the
  // presentation, the steadying hand's a power grip from its side (its
  // approach, square to the bore's line from its shoulder, is the same
  // wherever along the line it holds).
  const presentation: IAutoMovieMotionHumanArmTarget.ITarget = operateInsert
    .prepareMoving(context, mechanism, tool, props.socket)
    .target(context.entry.posture, 0);
  const shoulderA: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex[`${A}UpperArm`]]!.worldPosition;
  const shoulderB: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex[`${B}UpperArm`]]!.worldPosition;
  const offB: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    at(0),
    shoulderB,
  );
  const approach: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      offB,
      AutoMovieEngineVector3.scale(n, AutoMovieEngineVector3.dot(offB, n)),
    ),
  );
  const turnB: IAutoMovieQuaternion = humanGraspHand(body, B, {
    point: at(0),
    approach,
    axis: inward,
    width: run.width,
  }).rotation;
  // Each wrist lies a fixed offset behind its grip on the line, the grip's
  // own offset in the hand turned by the hand's fixed attitude; the arm's
  // reach bounds the wrist, so each grip reaches the line as from its
  // shoulder moved on by that offset.
  function wrist(
    side: AutoMovieHumanSide,
    turn: IAutoMovieQuaternion,
  ): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      turn,
      HumanHand.offset(body, side, "grip", "relaxed").point,
    );
  }
  const trajectory: operateLongInsertTrajectory.IResult =
    operateLongInsertTrajectory({
      mouth: props.socket.point,
      normal: n,
      shoulders: {
        A: AutoMovieEngineVector3.add(
          shoulderA,
          wrist(A, presentation.rotation),
        ),
        B: AutoMovieEngineVector3.add(shoulderB, wrist(B, turnB)),
      },
      step: toward,
      reach: props.reach * (body.measure.upperArm + body.measure.forearm),
      grip: tool.length,
      shaft: run,
      clear: breadth / 2,
      gap: breadth,
      depth: mechanism.depth!,
      withdraw: true,
    });
  // The phases' lengths: a stroke at the pace, a slide in its aimed time, a
  // step for its walk; the first stance, when it is not the entry's, is
  // stepped to before the hands present the staff. Each step's walk starts
  // from the entry for the first, then from the legs the walk before it ended
  // on (`operateLongInsertStep`).
  const opening: IAutoMovieMotionHumanActionPlan | undefined =
    Math.abs(trajectory.presented.x) > 1e-6
      ? operateLongInsertStep(
          context,
          toward,
          0,
          trajectory.presented.x,
          undefined,
        )
      : undefined;
  let ended: IAutoMovieMotionHumanPosture | undefined = opening?.posture(
    opening.duration,
  );
  const walks: (IAutoMovieMotionHumanActionPlan | undefined)[] = [];
  for (const s of trajectory.segments) {
    if (s.kind !== "step") {
      walks.push(undefined);
      continue;
    }
    const walk: IAutoMovieMotionHumanActionPlan = operateLongInsertStep(
      context,
      toward,
      s.from.x,
      s.to.x,
      ended,
    );
    ended = walk.posture(walk.duration);
    walks.push(walk);
  }
  const lengths: number[] = trajectory.segments.map(
    (s: operateLongInsertTrajectory.ISegment, k: number): number => {
      if (s.kind === "step") return walks[k]!.duration;
      if (s.kind === "push" || s.kind === "pull")
        return Math.abs(s.to.uA - s.from.uA) / props.pace;
      const travel: number =
        s.kind === "slideA"
          ? Math.abs(s.to.uA - s.from.uA)
          : Math.abs(s.to.uB - s.from.uB);
      return humanTimingAimed(travel, props.width);
    },
  );
  const held: IAutoMovieResolvedBone =
    bones[AutoMovieEngineBoneIndex[`${A}Hand`]]!;
  const entrySocket: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    held.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(
      held.worldRotation,
      HumanHand.offset(body, A, "grip").point,
    ),
  );
  const reaching: number = humanTimingAimed(
    AutoMovieEngineVector3.distance(entrySocket, presentation.point),
    props.width,
  );
  const clock: IAutoMovieMotionClock = motionClockPhrase({
    prepare: (opening?.duration ?? 0) + reaching,
    wait: HUMAN_TIMING_PAUSES.brief,
    attack: lengths.reduce((a: number, b: number): number => a + b, 0),
    hold: HUMAN_TIMING_PAUSES.brief,
    retract: reaching,
  });
  const duration: number = clock.duration;
  const start: number = clock.at("strokeStart");
  const starts: number[] = [];
  let cursor: number = start;
  for (const length of lengths) {
    starts.push(cursor);
    cursor += length;
  }

  // The state at a time: the segment it lies in, eased between its ends. The
  // segments follow one another, so the segment is the last that has started.
  function state(t: number): operateLongInsertTrajectory.IState {
    const k: number =
      AutoMovieEngineKeyframeSearch.firstAfter(
        trajectory.segments.length,
        (index: number): number => starts[index]!,
        t,
      ) - 1;
    if (k < 0) return trajectory.presented;
    const seg: operateLongInsertTrajectory.ISegment = trajectory.segments[k]!;
    if (t >= starts[k]! + lengths[k]!) return seg.to;
    const u: number = AutoMovieEngineMotionSampling.minimumJerkShare(
      Math.min(1, (t - starts[k]!) / Math.max(lengths[k]!, 1e-9)),
    );
    return {
      x: seg.from.x + (seg.to.x - seg.from.x) * u,
      uA: seg.from.uA + (seg.to.uA - seg.from.uA) * u,
      uB: seg.from.uB + (seg.to.uB - seg.from.uB) * u,
      slide: seg.from.slide + (seg.to.slide - seg.from.slide) * u,
    };
  }

  // The base: standing at each stance, each step its walk.
  const windows: operateLongInsert.IWindow[] = [
    ...(opening === undefined
      ? []
      : [{ from: 0, plan: opening, to: trajectory.presented.x }]),
    ...trajectory.segments.flatMap(
      (
        s: operateLongInsertTrajectory.ISegment,
        k: number,
      ): operateLongInsert.IWindow[] =>
        s.kind === "step"
          ? [{ from: starts[k]!, plan: walks[k]!, to: s.to.x }]
          : [],
    ),
  ];
  // Standing between the steps: where the last finished walk ended. The
  // windows follow one another, so it is the last that has ended.
  function stood(t: number): IAutoMovieMotionHumanPosture {
    const k: number =
      AutoMovieEngineKeyframeSearch.firstAfter(
        windows.length,
        (index: number): number => windows[index]!.from + windows[index]!.plan.duration,
        t,
      ) - 1;
    const done: operateLongInsert.IWindow | undefined = windows[k];
    return operateLongInsertStep.standing(
      context.entry.posture,
      toward,
      done?.to ?? 0,
      done?.plan.posture(done.plan.duration),
    );
  }
  // The feet stand on the entry's supports between the steps, and on each
  // walk's own windows through it.
  function standing(
    from: number,
    to: number,
  ): IAutoMovieMotionHumanContactWindow[] {
    return to > from
      ? context.entry.supports.map(
          (s: IAutoMovieMotionHumanContactWindow): IAutoMovieMotionHumanContactWindow => ({
            ...s,
            from: from / duration,
            to: to / duration,
          }),
        )
      : [];
  }
  const stands: IAutoMovieMotionHumanContactWindow[] = [];
  let open: number = 0;
  for (const w of windows) {
    stands.push(...standing(open, w.from));
    for (const c of w.plan.contacts)
      stands.push({
        ...c,
        from: (w.from + c.from * w.plan.duration) / duration,
        to: (w.from + c.to * w.plan.duration) / duration,
      });
    open = w.from + w.plan.duration;
  }
  stands.push(...standing(open, duration));
  // The hands keep the grips they entered with through each step's walk.
  const gripping: IAutoMovieMotionHumanPosture["joints"] =
    operateLongInsertStep.grips(context.entry.posture);
  const base: IAutoMovieMotionHumanActionPlan = {
    duration,
    events: [],
    contacts: stands,
    posture: (
      t: number,
      channels?: readonly AutoMovieMotionHumanChannel[],
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture => {
      const w: operateLongInsert.IWindow | undefined =
        windows[
          AutoMovieEngineKeyframeSearch.firstAfter(
            windows.length,
            (index: number): number => windows[index]!.from,
            t,
          ) - 1
        ];
      if (w !== undefined && t < w.from + w.plan.duration) {
        const walked: IAutoMovieMotionHumanPosture = w.plan.posture(
          t - w.from,
          channels,
          projection,
        );
        return { ...walked, joints: { ...walked.joints, ...gripping } };
      }
      return stood(t);
    },
  };

  // The two arms, each translating along the axis with its fixed attitude.
  const ready: number = clock.at("ready");
  const relax: number = clock.at("relax");
  function arm(
    side: AutoMovieHumanSide,
    goal: (t: number) => IAutoMovieMotionHumanArmTarget.ITarget,
  ): IAutoMovieMotionHumanPrimitive {
    return humanArmCarryCarried({
      body,
      side,
      from: 0,
      to: duration,
      span: { start: 0, ready, relax, end: duration },
      rest: humanArmAnglesAngles(context.entry.pose, side),
      // The hands carry the rigid staff, so a hand off its site moves the
      // insertion off its line by as much: the hand may land within half the
      // width the insertion is aimed at, the width its movement time reads.
      disc: props.width / 2,
      weight: (t: number): number =>
        clock.envelope(["start", "ready"], ["relax", "end"], t),
      goal: (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieHumanLimbGoal =>
        humanArmTargetGoal(body, side, {
          ...goal(t),
          bend: AutoMovieMotionHumanBend.hang(body, posture, side),
        }),
    });
  }
  const carrying: IAutoMovieMotionHumanPrimitive = arm(
    A,
    (t: number): IAutoMovieMotionHumanArmTarget.ITarget => ({
      ...presentation,
      point: AutoMovieEngineVector3.add(
        presentation.point,
        AutoMovieEngineVector3.scale(n, state(t).uA - trajectory.presented.uA),
      ),
    }),
  );
  const steadying: IAutoMovieMotionHumanPrimitive = arm(
    B,
    (t: number): IAutoMovieMotionHumanArmTarget.ITarget => ({
      surface: "grip",
      shape: "relaxed",
      point: at(state(t).uB),
      rotation: turnB,
      bend: { x: 0, y: 0, z: 0 },
    }),
  );
  // The steadying hand's bearing on the staff over a share of the act.
  function steadied(
    from: number,
    to: number,
  ): IAutoMovieMotionHumanContactWindow {
    return {
      part: `${B}Hand`,
      kind: "grip",
      from,
      to,
      support: { kind: "prop", subject: mechanism.prop, carries: false },
    };
  }
  const composed: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base,
    clock,
    contact: "strokeEnd",
    primitives: [carrying, steadying],
  });
  // The carrying hand holds the staff throughout, the staff moving in it as
  // it slides; the steadying hand bears on it without carrying it wherever
  // it keeps its place on the staff, and lets go of it as it slides along.
  const along: IAutoMovieVector3 = tool.axis;
  const bears: IAutoMovieMotionHumanContactWindow[] = [];
  let since: number = ready;
  for (const [k, s] of trajectory.segments.entries()) {
    if (s.kind !== "slideB") continue;
    if (starts[k]! > since)
      bears.push(steadied(since / duration, starts[k]! / duration));
    since = starts[k]! + lengths[k]!;
  }
  if (relax > since) bears.push(steadied(since / duration, relax / duration));
  return {
    ...composed,
    hands: [A, B],
    contacts: [
      ...composed.contacts,
      {
        part: `${A}Hand`,
        kind: "grip",
        from: 0,
        to: 1,
        support: { kind: "prop", subject: mechanism.prop },
        inHand: (ratio: number): IAutoMovieRigidTransform => ({
          position: AutoMovieEngineVector3.scale(
            along,
            state(ratio * duration).slide,
          ),
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        }),
      },
      ...bears,
    ],
  };
}

/*
 * The inputs of operateLongInsert and the staff's run it reads.
 */
export namespace operateLongInsert {
  /*
   * A hand's breadth as a share of its length: a 2016 adult hand survey gives
   * P50 breadths of 86 and 80 mm against lengths of 188 and 177 mm for men and
   * women (https://pmc.ncbi.nlm.nih.gov/articles/PMC9225906/, read through a
   * search summary). The two hands hold a breadth apart on the staff, and the
   * leading hand stops half a breadth off the muzzle's face.
   */
  export const BREADTH: number = 0.45;

  /*
   * What `operate` passes.
   */
  export interface IProps extends operateInsertRoute.IConstants {
    /*
     * The insertion, its depth resolved.
     */
    mechanism: IAutoMovieMotionHumanOperateInsert.IMechanism;

    /*
     * The hand that holds the staff.
     */
    side: AutoMovieHumanSide;

    /*
     * The staff as that hand holds it.
     */
    tool: IAutoMovieMotionHumanStrikingHeld.ITool;

    /*
     * The socket's mouth and outward normal, world.
     */
    socket: IAutoMovieMotionHumanOperateInsert.ITargetSocket;
  }

  /*
   * A step window of the base.
   */
  export interface IWindow {
    /*
     * Its first second.
     */
    from: number;

    /*
     * Its walk.
     */
    plan: IAutoMovieMotionHumanActionPlan;

    /*
     * The stance it reaches.
     */
    to: number;
  }
}

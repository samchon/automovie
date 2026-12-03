import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionEvent,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMoviePose,
} from "@automovie/interface";

import { HumanSwingPumpData } from "../../carrier/internal/HumanSwingPumpData";
import { prepareHumanLegGoal } from "../../compose/internal/humanLegGoal";
import type { IHumanLimbKey } from "../../compose/prepared/IHumanLimbKey";
import type { IHumanPlan } from "../../compose/prepared/IHumanPlan";
import { prepareHumanJointTrack } from "../../compose/prepared/prepareHumanJointTrack";
import { prepareHumanLimbTrack } from "../../compose/prepared/prepareHumanLimbTrack";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { prepareHumanPlan } from "../../compose/prepared/prepareHumanPlan";
import { prepareHumanRootTrack } from "../../compose/prepared/prepareHumanRootTrack";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { prepareExternalHumanFrame } from "./prepareHumanFrame";

/**
 * Keep the seated entry's existing ground plants while its seat moves.
 *
 * The carrying-frame split follows JoltPhysics 7f019b7,
 * Samples/Tests/Character/CharacterSpaceShipTest.cpp (MIT). Ground contact
 * remains independent of that frame, as in HumanSeesawRide.
 */
export function prepareBaseSeatRide(
  context: IAutoMovieMotionHumanActionContext,
  plan: IHumanPlan,
): IAutoMovieMotionHumanPreparedPart {
  const { entry, body }: IAutoMovieMotionHumanActionContext = context;
  if (entry.base.kind !== "seated") return prepareHumanPlan(plan);
  const seated: IAutoMovieMotionHumanPreparedPart = prepareHumanPlan({ ...plan, base: entry.base });
  const feet: readonly IAutoMovieMotionHumanEntryState.ISupport[] = entry.supports.filter(
    ({ part, kind, support }): boolean =>
      kind === "plant" && support.kind === "ground" &&
      ((part === "leftFoot" && entry.feet.left.planted) ||
        (part === "rightFoot" && entry.feet.right.planted)),
  );
  if (feet.length === 0) return seated;
  const times: readonly number[] = [0, plan.end];
  const samples: readonly IAutoMovieMotionHumanPosture[] = times.map(
    (time): IAutoMovieMotionHumanPosture => plan.posture(time),
  );
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, ["hips", "leftUpperLeg", "rightUpperLeg"]);
  const poses: readonly IAutoMoviePose[] = samples.map(
    (posture): IAutoMoviePose => resolve({ ...posture, limbs: {} }).pose,
  );
  return prepareHumanPart({
    ...seated,
    tracks: [...seated.tracks, ...feet.map(track)],
    contacts: [...seated.contacts, ...feet.map(
      (foot): IAutoMovieMotionHumanPreparedContact => ({ ...foot, start: 0, end: 1 }),
    )],
  });

  function track({ part }: IAutoMovieMotionHumanEntryState.ISupport): ReturnType<typeof prepareHumanLimbTrack> {
    const side: AutoMovieHumanSide = part === "leftFoot" ? "left" : "right";
    const foot: IAutoMovieMotionHumanEntryState.IFoot = entry.feet[side];
    const goal: ReturnType<typeof prepareHumanLegGoal> = prepareHumanLegGoal(body, side);
    return prepareHumanLimbTrack({
      start: 0,
      end: plan.end,
      body,
      limb: `${side}Leg`,
      command: "AutoMovieMotionHumanBase.ride",
      ...(context.work === undefined ? {} : { work: context.work }),
      keys: times.map((time, i): IHumanLimbKey => ({
        type: "stop",
        time,
        pose: poses[i]!,
        goal: { ...goal(samples[i]!, foot, false), reach: "exact", rotation: foot.rotation },
      })),
    });
  }
}

/**
 * Key the seated pump from its carrier's published turning instants.
 *
 * The trunk extension and knee flexion use carrier/internal/HumanSwingPump.ts.
 * The fixture supplies the turning instants, so preparation needs no scan of
 * the seat trajectory.
 */
export function prepareBasePump<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IPump<Instant>,
  entered: IAutoMovieMotionHumanPreparedPart,
): IAutoMovieMotionHumanPreparedPart {
  const { phases, seat, hands }: IAutoMovieMotionHumanBase.IPump<Instant> = props;
  const start: number = phases.time(props.start);
  const end: number = phases.time(props.end);
  if (!(0 <= start && start < end && end <= phases.end))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter", axis: "end", value: end,
      reason: "the pump needs an ordered window inside the action",
      fix: "place the end after the start within the phases",
    });
  const lean: number = AutoMovieMotionHumanRefusal.Bound.within("lean", props.lean ?? 30, 0, 45, "deg");
  const { entry, offset }: IAutoMovieMotionHumanActionContext = context;
  const subject: string = seat.entity ?? context.subject;
  const carrier: IAutoMovieMotionEntityReader | undefined = context.entity?.(subject);
  if (carrier === undefined || carrier.cycle("swing") === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant", axis: "seat", value: seat,
      reason: "the seat has no published swing cycle",
      fix: "place the swing before the rider and publish its turning instants",
    });
  const target: ReturnType<typeof prepareExternalHumanFrame> = prepareExternalHumanFrame(context, seat);
  const opening: IAutoMovieRigidTransform = target.at(0);
  const rotation = entry.pose.root?.rotation ?? humanPostureHeading(entry.posture);
  const relative: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareRelative(opening)({
    position: entry.pose.root?.translation ?? entry.posture.root,
    rotation,
  });
  const marks: number[] = [];
  let next: number | undefined;
  for (let i: number = 1; ; ++i) {
    const time: number | undefined = carrier.instant(`turn${i}`);
    if (time === undefined) break;
    const local: number = time - offset;
    if (local > end) {
      next = local;
      break;
    }
    if (local > start) marks.push(local);
  }
  const first: number = marks[0] ?? next ?? end;
  const ahead: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 });
  const direction: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(target.at(first).position, target.at(start).position);
  let extending: boolean = AutoMovieEngineVector3.dot(ahead, direction) >= 0;
  const poses: IPumpKey[] = [{ time: start }];
  add(start + Math.min(HumanSwingPumpData.TURN / 2, (first - start) / 3), extending);
  for (const [i, mark] of marks.entries()) {
    const previous: number = marks[i - 1] ?? start;
    const after: number = marks[i + 1] ?? end;
    const half: number = Math.min(HumanSwingPumpData.TURN / 2, (mark - previous) / 3, (after - mark) / 3);
    add(mark - half, extending);
    extending = !extending;
    add(Math.min(end, mark + half), extending);
  }
  add(end, extending);

  const grips: IAutoMovieMotionHumanPreparedContact[] = [];
  const gripInputs: IAutoMovieMotionHumanPreparedInput[] = [];
  const gripTracks: ReturnType<typeof prepareHumanLimbTrack>[] = [];
  const gripSides: readonly AutoMovieHumanSide[] = SIDES.filter(
    (side): boolean => hands?.[side] !== undefined,
  );
  const demand: readonly AutoMovieHumanoidBone[] = gripSides.flatMap(
    (side): AutoMovieHumanoidBone[] => [`${side}Hand`, `${side}LowerArm`],
  );
  const bones: IAutoMovieResolvedBones | undefined =
    demand.length === 0 ? undefined : context.body.poseResolution.prepareBones(demand).map(entry.pose);
  const spine: ReturnType<typeof joint> = joint("spine");
  const poseKeys: readonly IPumpPoseKey[] = bones === undefined ? [] :
    [...(start === 0 ? [] : [{ time: 0 }]), ...poses].map(poseKey);
  for (const side of gripSides) {
    const site: IAutoMovieMotionFrameTargetSite | undefined = hands?.[side];
    if (site === undefined) continue;
    const part = `${side}Hand` as const;
    const held: IAutoMovieMotionHumanEntryState.ISupport | undefined = entry.supports.find(
      (contact): boolean =>
        contact.kind === "grip" && contact.part === part && contact.support.kind === "prop" &&
        contact.support.subject === (site.entity ?? context.subject) && contact.support.point === site.site,
    );
    if (held === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach", axis: `hands.${side}`, value: site,
        reason: "the pump carries a chain grip already established at entry",
        fix: "grip the chain before entering the pump",
      });
    grips.push({ ...held, start: 0, end: 1 });
    const frame: ReturnType<typeof prepareExternalHumanFrame> = prepareExternalHumanFrame(context, site);
    const first: IAutoMovieRigidTransform = frame.at(0);
    const bind: ReturnType<typeof AutoMovieEngineRigidTransform.prepareRelative> =
      AutoMovieEngineRigidTransform.prepareRelative(first);
    const hand = bones![AutoMovieEngineBoneIndex[part]]!;
    const elbow = bones![AutoMovieEngineBoneIndex[`${side}LowerArm`]]!;
    const wrist: IAutoMovieRigidTransform = bind({ position: hand.worldPosition, rotation: hand.worldRotation });
    const bend: IAutoMovieVector3 = bind({ position: elbow.worldPosition, rotation: hand.worldRotation }).position;
    const input: string = `pump.${part}`;
    gripInputs.push({ name: input, target: site });
    gripTracks.push(prepareHumanLimbTrack({
      start: 0,
      end: phases.end,
      input,
      body: context.body,
      limb: `${side}Arm`,
      command: "AutoMovieMotionHumanBase.pump",
      ...(context.work === undefined ? {} : { work: context.work }),
      keys: poseKeys.map(({ time, pose }): IHumanLimbKey => ({
        type: "stop", time, pose, frame: time === 0 ? first : frame.at(time),
        goal: { point: wrist.position, rotation: wrist.rotation, bend, reach: "exact" },
      })),
    }));
  }
  return prepareHumanPart({
    ...entered,
    tracks: [
      ...entered.tracks,
      prepareHumanRootTrack({
        start: 0,
        end: phases.end,
        input: "pump.seat",
        position: [{ type: "stop", time: 0, value: relative.position }],
        rotation: [{ type: "stop", time: 0, value: relative.rotation }],
      }),
      spine,
      joint("leftLowerLeg"),
      joint("rightLowerLeg"),
      ...gripTracks,
    ],
    inputs: [...entered.inputs, { name: "pump.seat", target: seat }, ...gripInputs],
    events: marks.map((time, i): IAutoMovieMotionEvent => ({ name: `turn${i + 1}`, time })),
    contacts: [
      { part: "seat", kind: "seat", start: 0, end: 1, support: { kind: "prop", subject, point: seat.site, carries: false } },
      ...grips,
    ],
    ends: entry.base,
  });

  function add(time: number, extend: boolean): void {
    if (poses.at(-1)!.time < time) poses.push({ time, extend });
  }

  function pumpFlexion(bone: PumpBone, extend: boolean | undefined): number {
    const initial: number = entry.posture.joints[bone]?.[0] ?? 0;
    if (extend === undefined) return initial;
    return bone === "spine"
      ? initial - (extend ? lean : 0)
      : extend ? HumanSwingPumpData.EXTENDED : HumanSwingPumpData.TUCKED;
  }

  function poseKey({ time, extend }: IPumpKey): IPumpPoseKey {
    const frame: IAutoMovieRigidTransform = time === 0 ? opening : target.at(time);
    const root: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(frame)(relative);
    const flexion: number = pumpFlexion("spine", extend);
    const saved = entry.posture.joints.spine;
    return {
      time,
      pose: {
        ...entry.pose,
        root: AutoMovieEngineTransform.of(root.position, root.rotation),
        joints: [
          ...entry.pose.joints.filter(({ bone }): boolean => bone !== "spine"),
          { bone: "spine", flexion, abduction: saved?.[1] ?? 0, twist: saved?.[2] ?? 0 },
        ],
      },
    };
  }

  function joint(bone: PumpBone): ReturnType<typeof prepareHumanJointTrack> {
    const saved: IAutoMovieMotionHumanPosture["joints"][AutoMovieHumanoidBone] = entry.posture.joints[bone];
    const abduction: number = saved?.[1] ?? 0;
    const twist: number = saved?.[2] ?? 0;
    return prepareHumanJointTrack({
      start,
      end: phases.end,
      bone,
      blend: "replace",
      angles: poses.map(({ time, extend }) => ({
        type: "stop",
        time,
        value: {
          x: pumpFlexion(bone, extend),
          y: abduction,
          z: twist,
        },
      })),
    });
  }
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
type PumpBone = "spine" | "leftLowerLeg" | "rightLowerLeg";
interface IPumpKey {
  time: number;
  extend?: boolean;
}
interface IPumpPoseKey {
  time: number;
  pose: IAutoMoviePose;
}

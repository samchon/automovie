import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmWrestle,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionMeetingKind,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { HUMAN_ARM_CLEARANCE_DIGITS } from "../arm-clearance/HUMAN_ARM_CLEARANCE_DIGITS";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareHumanCollidersPlaced } from "../collider-placement/prepareHumanCollidersPlaced";
import { prepareCloseHumanGrip } from "../grasp-target/prepareCloseHumanGrip";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import { prepareHumanTrunkPosePivot } from "../trunk-pose/prepareHumanTrunkPosePivot";
import type { IArmWrestleTabletop } from "./IArmWrestleTabletop";
import { prepareTabletopArmWrestle } from "./prepareTabletopArmWrestle";

/** Prepare one staged role on the shared tabletop contest clock. */
export function prepareArmWrestleRole(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanArmWrestle.IParams>,
): IAutoMovieMotionHumanPrepared {
  const params = context.params;
  const { role, partner, timing, sway, pin } = params;
  const other = role === "winner" ? "loser" : "winner";
  if (partner === context.subject || context.entry.base.kind !== "seated")
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant", axis: "roles", value: partner,
      reason: "the contest requires a seated performer and a distinct partner",
      fix: "seat both roles and name the other performer as the partner",
    });
  if (context.entry.holds.right !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance", axis: "hand", value: context.entry.holds.right,
      reason: "the right hand still holds a prop",
      fix: "put the prop down before setting the contest grip",
    });
  for (const [phase, time] of Object.entries(timing))
    AutoMovieMotionHumanRefusal.Bound.above(`timing.${phase}`, time, 0, "s");
  AutoMovieMotionHumanRefusal.Bound.within("pin", pin, 0, 90, "deg", "minimum");
  AutoMovieMotionHumanRefusal.Bound.within("sway", sway, 0, pin, "deg");
  const pads: Readonly<Record<IAutoMovieMotionHumanArmWrestle.Role, IAutoMovieMotionHumanArmWrestle.IParamsPad>> = role === "winner"
    ? { winner: params.pad ?? params.surface, loser: params.partnerPad ?? params.surface }
    : { loser: params.pad ?? params.surface, winner: params.partnerPad ?? params.surface };
  const contest = [
    role === "winner" ? context.subject : partner,
    role === "loser" ? context.subject : partner,
    params.table.x, params.table.z,
    params.surface.prop, params.surface.point,
    pads.winner.prop, pads.winner.point, pads.loser.prop, pads.loser.point,
    timing.approach, timing.ready, timing.struggle, timing.press, timing.hold, timing.recover, sway, pin,
  ];
  const kind: IAutoMovieMotionMeetingKind = {
    name: `armWrestle:${JSON.stringify(contest)}`,
    roles: ["loser", "winner"],
    contacts: {},
    timing: () => ({
      ready: timing.approach,
      stroke: timing.approach,
      relax: timing.approach + timing.ready + timing.struggle + timing.press + timing.hold,
    }),
    tabletop: prepareTabletopArmWrestle(context, params, pads),
  };
  const meeting = context.meeting(kind, role, [{ role: other, subject: partner }]);
  const matched = meeting.tabletop as IArmWrestleTabletop | undefined;
  const approach = meeting.instants.stroke - context.offset;
  if (matched === undefined || approach <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant", axis: "roles", value: partner,
      reason: "the paired tabletop key must follow both seated starts",
      fix: "stage both seated roles together and allow time to reach the table",
    });

  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: approach, fixed: true, event: false },
      { name: "set", length: timing.ready, fixed: true },
      { name: "go", length: timing.struggle, fixed: true },
      { name: "turn", length: timing.press, fixed: true },
      { name: "pin", length: timing.hold, fixed: true },
      { name: "relax", length: timing.recover, fixed: true },
    ],
  });
  const own = matched.poses[role]!;
  const rival = matched.poses[other]!;
  const entry = context.entry.posture;
  const freeDigits = { ...entry.digits };
  delete freeDigits.rightThumb;
  delete freeDigits.rightIndex;
  delete freeDigits.rightMiddle;
  delete freeDigits.rightRing;
  delete freeDigits.rightLittle;
  const read = preparePoseBones(context.body);
  const partnerBody = context.performer(partner).body;
  const partnerHand = partnerBody.colliders.bones.filter(isRightHand);
  const rivalBones = preparePoseBones(partnerBody, ["rightLowerArm", ...partnerHand])(rival);
  const bones = read(own);
  const previous = read(context.entry.pose);
  const ownElbow = bones[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition;
  const otherElbow = rivalBones[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition;
  const loser = role === "loser" ? ownElbow : otherElbow;
  const winner = role === "winner" ? ownElbow : otherElbow;
  const axis = AutoMovieEngineVector3.subtract(winner, loser);
  const rotate = AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  const wrist = bones[AutoMovieEngineBoneIndex.rightHand]!;
  const enteredWrist = previous[AutoMovieEngineBoneIndex.rightHand]!;
  const fromElbow = previous[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition;
  const pitch = matched.pitch[role];
  const lean = prepareHumanTrunkPosePivot(context.body);
  const elbowTo = AutoMovieEngineVector3.prepareLerp(fromElbow, ownElbow);
  const handTo = AutoMovieEngineQuaternion.prepareSlerp(enteredWrist.worldRotation, wrist.worldRotation);
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const rivalGrip = prepareHumanCollidersPlaced(partnerBody, partnerHand)(rivalBones)
    .flatMap(({ pose, shapes }) => shapes.map((shape) => ({ shape, frame: pose })));
  const relaxed = HumanHandShape("right", "relaxed");
  const entryDigits = { ...relaxed };
  for (const bone of Object.keys(relaxed) as AutoMovieHumanoidBone[]) {
    const angle = entry.joints[bone];
    if (angle !== undefined) entryDigits[bone] = angle;
  }
  const closed = prepareCloseHumanGrip(context.body, "right", "power")(
    { point: wrist.worldPosition, rotation: wrist.worldRotation }, rivalGrip,
    entryDigits,
  ).joints;
  const digits = (Object.keys(closed) as AutoMovieHumanoidBone[]).map((bone) => {
    const from = entry.joints[bone] ?? relaxed[bone]!;
    const to = closed[bone]!;
    return { bone, from, change: [to[0] - from[0], to[1] - from[1], to[2] - from[2]] as const };
  });
  const atSet = phases.time("set");
  const go = phases.time("go");
  const turn = phases.time("turn");
  const atPin = phases.time("pin");
  const release = phases.time("relax");
  const end = phases.end;
  const handed = AutoMovieEngineVector3.subtract(wrist.worldPosition, ownElbow);
  const bearing = matched.bearings[role];
  const startPoint = enteredWrist.worldPosition;
  const finish = turnHand(pin);
  // Lift outside the face before crossing it, and clear the face before lowering.
  const up = { ...startPoint, y: Math.max(startPoint.y, wrist.worldPosition.y) };
  const rise = AutoMovieEngineVector3.prepareLerp(startPoint, up);
  const approachGrip = AutoMovieEngineVector3.prepareLerp(up, wrist.worldPosition);
  const withdrawGrip = AutoMovieEngineVector3.prepareLerp(finish.point, up);
  const lower = AutoMovieEngineVector3.prepareLerp(up, startPoint);
  const handBack = AutoMovieEngineQuaternion.prepareSlerp(finish.rotation, enteredWrist.worldRotation);
  const inverse = AutoMovieEngineMotionSampling.prepareMinimumJerkTime();
  const keys = [atSet, go, go + (turn - go) * inverse(0.25), go + (turn - go) * inverse(0.75),
    turn, (turn + atPin) / 2, atPin, release];

  function angleAt(time: number): number {
    return time < turn
      ? sway * Math.sin(2 * Math.PI * share((time - go) / (turn - go)))
      : pin * share((time - turn) / (atPin - turn));
  }

  function turnHand(angle: number) {
    const spin = rotate(angle);
    return {
      point: AutoMovieEngineVector3.add(ownElbow, AutoMovieEngineQuaternion.rotateVector(spin, handed)),
      rotation: AutoMovieEngineQuaternion.multiply(spin, wrist.worldRotation),
    };
  }

  function posture(t: number): IAutoMovieMotionHumanPosture {
    if (t <= 0 || end <= t) return entry;
    const approach = t < atSet ? share(t / atSet) : 1;
    const back = t > release ? share((t - release) / (end - release)) : 0;
    const weight = approach * (1 - back);
    const posed = lean(entry, { pitch: pitch * weight, roll: 0 });
    const grip = share((t - atSet) / timing.ready) * (1 - back);
    const joints = { ...posed.joints };
    for (const { bone, from, change } of digits)
      joints[bone] = [from[0] + grip * change[0], from[1] + grip * change[1], from[2] + grip * change[2]];
    const arm = t < atSet
      ? {
          point: t < atSet / 2 ? rise(share(2 * t / atSet)) : approachGrip(share(2 * t / atSet - 1)),
          rotation: handTo(approach),
        }
      : t > release
        ? {
            point: back < 0.5 ? withdrawGrip(share(2 * back)) : lower(share(2 * back - 1)),
            rotation: handBack(back),
          }
        : turnHand(angleAt(t));
    return {
      ...posed,
      joints,
      digits: freeDigits,
      limbs: {
        ...posed.limbs,
        rightArm: {
          ...arm,
          bend: elbowTo(weight),
          elbow: "placed",
        },
      },
    };
  }
  function verify(bones: IAutoMovieResolvedBones, time: number): void {
    const reached = bones[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition;
    const hand = bones[AutoMovieEngineBoneIndex.rightHand]!;
    const wristGoal = turnHand(angleAt(time));
    const measured = bearing.read(bones);
    if (AutoMovieEngineVector3.distance(reached, ownElbow) > AutoMovieEngineFilmTolerance.SITE ||
        measured === undefined || measured.clearance > AutoMovieEngineFilmTolerance.SITE ||
        measured.clearance < -AutoMovieEngineFilmTolerance.RIGID)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach", axis: "pin", value: pin,
        reason: "the asked turn moves the displayed elbow off its planted table support",
        fix: "reduce the pin angle or bring the seated arms nearer the support faces",
      });
    if (AutoMovieEngineVector3.distance(hand.worldPosition, wristGoal.point) > AutoMovieEngineFilmTolerance.SITE ||
        AutoMovieEngineQuaternion.angle(hand.worldRotation, wristGoal.rotation) * 180 / Math.PI > AutoMovieEngineFilmTolerance.SITE_ATTITUDE)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach", axis: "clasp", value: partner,
        reason: "the displayed hand does not follow the paired clasp through its turn",
        fix: "adjust the seated entries or reduce the authored turn",
      });
  }
  const resolve = prepareResolveHumanPosture(context.body);
  for (const key of keys) verify(read(resolve(posture(key)).pose), key);
  const plan: IAutoMovieMotionHumanActionPlan = {
    base: context.entry.base,
    end,
    events: [],
    contacts: [
      ...context.entry.supports
        .filter(({ part }) => part !== "rightHand" && part !== "rightLowerArm" && part !== "rightUpperArm")
        .map((each) => ({ ...each, start: 0, end: 1 })),
      { kind: "bear", part: "rightLowerArm", support: bearing.support, material: bearing.material,
        start: atSet / end, end: release / end },
      { kind: "grip", part: "rightHand", support: { kind: "person", type: "bone", bone: "rightHand", subject: partner },
        start: go / end, end: release / end },
    ],
    posture,
    verifyDisplayed: (prepare, interval) => {
      const displayed = prepare(["rightLowerArm", "rightHand"]);
      for (const key of keys) {
        const at = interval.start + key;
        if (at <= interval.end) verify(displayed(at), key);
      }
    },
    hands: ["right"],
  };
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    family: "armWrestle",
    phases,
    base: prepareHumanPlan(planHumanAction(plan, context)),
    parts: [],
    decisive: "pin",
    interrupts: { any: [{ window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 }] },
  });
}

function isRightHand(bone: AutoMovieHumanoidBone): boolean {
  return bone === "rightHand" || (bone.startsWith("right") && HUMAN_ARM_CLEARANCE_DIGITS.test(bone));
}

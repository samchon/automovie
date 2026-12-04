import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanTurnHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanBodyFitFit } from "../../internal/body-fit/prepareHumanBodyFitFit";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareReadHumanFoot } from "../../posture/internal/prepareReadHumanFoot";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import { turnHumanPosture } from "../../posture/internal/turnHumanPosture";
import { prepareHumanJointTrack } from "../../internal/prepared-tracks/prepareHumanJointTrack";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { prepareHumanRootTrack } from "../../internal/prepared-tracks/prepareHumanRootTrack";
import { type IHumanKeyedSupportContact } from "./IHumanKeyedSupportContact";
import { prepareHumanKeyedSupportContact } from "./prepareHumanKeyedSupportContact";

/**
 * Fit the active contacts at authored keys and stance boundaries.
 *
 * Stance windows follow TOWR `d6c6787`, `nodes_variables_phase_based.h`
 * lines 38–49. The existing whole-body solve owns its support equations
 * (Bouyarmane and Kheddar 2010, §§ III–IV). Between keys the shared curve
 * owner interpolates the fitted poses.
 */
export function prepareHumanKeyedSupport<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ISupport<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const end: number = props.phases.end;
  if (!(end > 0 && Number.isFinite(end)))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "contacts",
      value: end,
      reason: "a supported action needs a positive finite duration",
      fix: "give the support at least one moving or holding phase",
    });
  let prior: number = -Infinity;
  const keys: readonly IPreferred[] = (props.keys ?? []).map(
    (key: IAutoMovieMotionHumanBase.ISupportKey<Instant>, i: number): IPreferred => {
      const time: number = props.phases.time(key.time);
      if (!(time >= 0 && time <= end && time > prior))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter", axis: `keys[${i}].time`, value: time,
          reason: "the posture keys must increase inside the action",
          fix: "give each posture a later instant inside the action",
        });
      prior = time;
      return { ...key, time, name: key.time };
    },
  );
  const contacts: readonly IHumanKeyedSupportContact[] = props.contacts.map(
    (contact: IAutoMovieMotionHumanBase.ISupportContact<Instant>, index: number): IHumanKeyedSupportContact =>
      prepareHumanKeyedSupportContact(context, props.phases, contact, index),
  );
  const boundaries: Set<number> = new Set([0, end]);
  for (const contact of contacts) {
    boundaries.add(contact.start);
    boundaries.add(contact.end);
  }
  const phases: readonly number[] = [...boundaries].sort(
    (a: number, b: number): number => a - b,
  );
  for (let i: number = 1; i < phases.length; ++i) {
    const start: number = phases[i - 1]!;
    if (!contacts.some((contact: IHumanKeyedSupportContact): boolean => contact.start <= start && start < contact.end))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter", axis: "contacts", value: start,
        reason: `no support bears from ${start} s`,
        fix: "keep a support open throughout each transfer",
      });
  }
  const swings: readonly ISwing[] = prepareSwings(contacts);
  const held: boolean =
    keys.length === 0 &&
    phases.length === 2 &&
    contacts.every((contact: IHumanKeyedSupportContact): boolean => contact.fixed);
  const times: readonly number[] = held
    ? [0]
    : [...new Set([
        ...phases,
        ...keys.map((key: IPreferred): number => key.time),
        ...swings.map((swing: ISwing): number => swing.time),
      ])].sort((a: number, b: number): number => a - b);

  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const joints: IAutoMovieMotionHumanPosture["joints"] = {
    ...entry.posture.joints,
  };
  for (const joint of entry.pose.joints)
    joints[joint.bone] = [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
  const preferred: IAutoMovieMotionHumanPosture = {
    ...entry.posture,
    limbs: {},
    joints,
  };
  const fit: ReturnType<typeof prepareHumanBodyFitFit> = prepareHumanBodyFitFit(
    { body },
  );
  const resolve: ReturnType<typeof prepareResolveHumanPosture> = prepareResolveHumanPosture(
    body,
  );
  const frames: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const centre: (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 = AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(
    body.massModel,
  );
  const feet: ReturnType<typeof prepareReadHumanFoot> = prepareReadHumanFoot(
    body,
  );
  const hull: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] = AutoMovieEngineMath.prepareConvexHull2D();
  const gripOrigin: IAutoMovieVector3 | undefined =
    props.balance === "free" ? openingGripCentre(contacts) : undefined;
  let key: number = 0;
  let stated: IPreferred | undefined;
  const posed: readonly IKey[] = times.map((time: number): IKey => {
    while (key < keys.length && keys[key]!.time <= time) stated = keys[key++];
    const active: readonly IHumanKeyedSupportContact[] = contacts.filter(({ start, end }: IHumanKeyedSupportContact): boolean => start <= time && time <= end);
    const settled: readonly IGoal[] = active.map((contact: IHumanKeyedSupportContact): IGoal => ({ contact, frame: contact.at(time) }));
    const lifted: readonly IGoal[] = swings.filter((swing: ISwing): boolean => swing.time === time);
    const goals: readonly IGoal[] = [...settled, ...lifted];
    const targets: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[] = goals.map(({ contact, frame }: IGoal, i: number): IAutoMovieMotionHumanBodyFitTypes.ITarget => ({
      bone: contact.frame.bone,
      point: contact.frame.point,
      goal: ZERO,
      frame,
      ...(i < settled.length ? { normal: { local: contact.frame.normal, world: INWARD } } : {}),
    }));
    for (const { contact, frame } of settled)
      if (contact.friction !== undefined && (
        props.balance === "free" || !contact.fixed ||
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, UP).y < 1 - 1e-12
      ))
        throw new AutoMovieMotionHumanRefusal({
          kind: "base", axis: `contacts[${contact.index}].friction`, value: contact.friction,
          reason: "only static horizontal supports admit a friction coefficient here",
          fix: "omit the coefficient or use a stationary horizontal support",
        });
    const seed: IAutoMovieMotionHumanPosture = stated === undefined ? preferred : postureAt(preferred, stated.posture, body.measure.stature);
    const grip: IAutoMovieVector3 | undefined =
      gripOrigin === undefined ? undefined : gripCentre(goals);
    const start: IAutoMovieMotionHumanPosture =
      gripOrigin === undefined || grip === undefined
        ? seed
        : {
            ...seed,
            root: AutoMovieEngineVector3.add(
              seed.root,
              AutoMovieEngineVector3.subtract(grip, gripOrigin),
            ),
          };
    const balancePoints: ReturnType<typeof prepareBalancePoints> | undefined =
      props.balance === "free" ? undefined : prepareBalancePoints(settled);
    const result: IAutoMovieMotionHumanBodyFitTypes.IResult = fit(
      { posture: seed, start, targets },
      balancePoints,
    );
    let failed: number = -1;
    let violation: number = 1;
    for (const [i, residual] of result.residuals.entries()) {
      const error: number = Math.max(
        residual.point / SITE_MM,
        residual.turn / AutoMovieEngineFilmTolerance.SITE_ATTITUDE,
      );
      if (error <= violation) continue;
      failed = i;
      violation = error;
    }
    if (failed !== -1) {
      const residual: IAutoMovieMotionHumanBodyFitTypes.IResidual =
        result.residuals[failed]!;
      const goal: IGoal = goals[failed]!;
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach", axis: `contacts[${goal.contact.index}].target`, value: residual.point / 1000,
        reason: `the contact misses by ${residual.point.toFixed(1)} mm and turns ${residual.turn.toFixed(1)} degrees at ${time} s`,
        fix: "bring the supports within reach of the same posture and align their normals",
      });
    }
    if (balancePoints !== undefined) {
      const bones: IAutoMovieResolvedBones = frames(resolve(result.posture).pose);
      const outside: number = AutoMovieEngineMath.preparePointHullDistance(
        hull(balancePoints(bones)),
      )(centre(bones));
      if (outside > AutoMovieEngineFilmTolerance.REFINEMENT)
        throw new AutoMovieMotionHumanRefusal({
          kind: "base", axis: "balance", value: outside,
          reason: `the centre of mass lies ${outside.toFixed(3)} m outside the support polygon at ${time} s`,
          fix: "widen the supports, adjust the posture, or use free balance",
        });
    }
    if (!result.feasible)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach", axis: `contacts[${active[0]!.index}].target`, value: time,
        reason: "no fitted posture retains these contacts within its joint and body-clearance limits",
        fix: "adjust the posture or bring its supported parts nearer",
      });
    return {
      time,
      type: boundaries.has(time) || (stated?.time === time && stated.stop)
        ? "stop"
        : "pass",
      posture: result.posture,
    };
  });
  const events: IAutoMovieMotionEvent[] = [
    ...keys.map(({ name, time }: IPreferred): IAutoMovieMotionEvent => ({ name, time })),
    ...contacts.flatMap(({ index, start, end }: IHumanKeyedSupportContact): IAutoMovieMotionEvent[] => [
      { name: `support${index + 1}.start`, time: start },
      { name: `support${index + 1}.end`, time: end },
    ]),
  ];
  return prepareHumanPart({
    tracks: tracks(posed, end),
    contacts: contacts.map(({ window }: IHumanKeyedSupportContact) => window),
    events,
    ...(props.ends === undefined ? {} : { ends: { kind: props.ends } }),
  });

  /** Bind the material points and the foot outlines that bear at this key. */
  function prepareBalancePoints(
    settled: readonly IGoal[],
  ): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3[] {
    const sides: AutoMovieHumanSide[] = [];
    const points: IAutoMovieVector3[] = [];
    for (const { contact, frame } of settled) {
      if (contact.window.kind === "grip") continue;
      if (contact.wholeFoot)
        sides.push(contact.window.part === "leftFoot" ? "left" : "right");
      else points.push(frame.position);
    }
    return (bones: IAutoMovieResolvedBones): IAutoMovieVector3[] => [
      ...points,
      ...feet(bones).base(sides),
    ];
  }
}

/** Use the opening grip pair as the root-placement reference for a transfer. */
function openingGripCentre(
  contacts: readonly IHumanKeyedSupportContact[],
): IAutoMovieVector3 | undefined {
  if (
    !contacts.some(
      (contact: IHumanKeyedSupportContact): boolean => contact.start > 0,
    ) ||
    !contacts.every(
      (contact: IHumanKeyedSupportContact): boolean =>
        contact.fixed && contact.window.kind === "grip",
    )
  )
    return undefined;
  return gripCentre(
    contacts
      .filter((contact: IHumanKeyedSupportContact): boolean => contact.start === 0)
      .map((contact: IHumanKeyedSupportContact): IGoal => ({
        contact,
        frame: contact.at(0),
      })),
  );
}

/** Balance the starting placement between one target for each hand. */
function gripCentre(goals: readonly IGoal[]): IAutoMovieVector3 | undefined {
  if (goals.length !== 2) return undefined;
  const first: IGoal = goals[0]!;
  const second: IGoal = goals[1]!;
  const a: IAutoMovieMotionHumanContactWindow["part"] =
    first.contact.window.part;
  const b: IAutoMovieMotionHumanContactWindow["part"] =
    second.contact.window.part;
  if (
    (a !== "leftHand" || b !== "rightHand") &&
    (a !== "rightHand" || b !== "leftHand")
  )
    return undefined;
  return AutoMovieEngineVector3.mean([
    first.frame.position,
    second.frame.position,
  ]);
}

/** A static support between two key poses moves through one cleared swing key. */
function prepareSwings(contacts: readonly IHumanKeyedSupportContact[]): ISwing[] {
  const ordered: readonly IHumanKeyedSupportContact[] = [...contacts].sort(
    (a, b): number => a.start - b.start,
  );
  const previous: Partial<Record<IHumanKeyedSupportContact["window"]["part"], IHumanKeyedSupportContact>> = {};
  const swings: ISwing[] = [];
  for (const contact of ordered) {
    const part: IHumanKeyedSupportContact["window"]["part"] = contact.window.part;
    const before: IHumanKeyedSupportContact | undefined = previous[part];
    previous[part] = contact;
    if (before === undefined || before.end >= contact.start || before.frame !== contact.frame) continue;
    const from: IAutoMovieRigidTransform = before.at(before.end);
    const to: IAutoMovieRigidTransform = contact.at(contact.start);
    const middle: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(from.position, to.position)(
      0.5,
    );
    swings.push({
      contact,
      time: before.end + (contact.start - before.end) / 2,
      frame: {
        position: {
          ...middle,
          y: Math.max(from.position.y, to.position.y) + contact.lift,
        },
        rotation: from.rotation,
      },
    });
  }
  return swings;
}

function postureAt(
  preferred: IAutoMovieMotionHumanPosture,
  key: IPreferred["posture"],
  stature: number,
): IAutoMovieMotionHumanPosture {
  const { rotation: _rotation, ...entry }: IAutoMovieMotionHumanPosture = preferred;
  return {
    ...entry,
    root: { ...entry.root, y: entry.root.y + key.lift * stature },
    yaw: entry.yaw + key.yaw,
    pitch: key.pitch,
    roll: key.roll,
    joints: { ...entry.joints, ...key.joints },
  };
}

function tracks(keys: readonly IKey[], end: number): IAutoMovieMotionHumanPreparedTrack[] {
  const roots: readonly IAutoMovieMotionHumanTurnHumanPosture.ITurned[] =
    keys.map(({ posture }: IKey) => turnHumanPosture(posture));
  const bones: Set<AutoMovieHumanoidBone> = new Set<AutoMovieHumanoidBone>();
  for (const { posture } of keys)
    for (const bone of Object.keys(posture.joints) as AutoMovieHumanoidBone[]) bones.add(bone);
  return [
    prepareHumanRootTrack({
      start: 0, end,
      position: keys.map(
        ({ time, type }: IKey, index: number): AutoMovieEngineMotionKeyCurve.IVectorKey =>
          ({ time, type, value: roots[index]!.position }),
      ),
      rotation: keys.map(
        ({ time, type }: IKey, index: number): AutoMovieEngineMotionKeyCurve.IRotationKey =>
          ({ time, type, value: roots[index]!.rotation }),
      ),
    }),
    ...[...bones].map((bone: AutoMovieHumanoidBone) =>
      prepareHumanJointTrack({
        bone, start: 0, end, blend: "replace",
        angles: keys.map(({ time, type, posture }: IKey): AutoMovieEngineMotionKeyCurve.IVectorKey => {
          const [x, y, z] = posture.joints[bone] ?? [0, 0, 0];
          return { time, type, value: { x, y, z } };
        }),
      }),
    ),
  ];
}

interface IGoal {
  contact: IHumanKeyedSupportContact;
  frame: IAutoMovieRigidTransform;
}

interface ISwing extends IGoal {
  time: number;
}

interface IPreferred {
  name: string;
  time: number;
  posture: IAutoMovieMotionHumanBase.ISupportKey["posture"];
  stop?: boolean;
}

interface IKey {
  time: number;
  type: "stop" | "pass";
  posture: IAutoMovieMotionHumanPosture;
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const INWARD: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
const SITE_MM: number = 1000 * AutoMovieEngineFilmTolerance.SITE;

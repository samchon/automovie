import {
  AutoMovieGeometryHumanoidJointAxes as Axes,
  AutoMovieGeometryMath as Geometry,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame as Rest } from "@automovie/human";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { prepareLimbIK } from "../limb-ik/prepareLimbIK";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import { handSite } from "./handSite";
import { limbFitViolation } from "./limbFitViolation";
import { solveContactSpin } from "./solveContactSpin";

/** Bring a hand surface or held prop working site to a face region and return. */
export function prepareReachFace(
  context: IGoalContext,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "reachFace" }>["props"],
): IAutoMovieResult<IReachFace, IAutoMovieCompilerFinding, null> {
  const { performer, action } = row;
  const { side, region, surface, prop } = props;
  const times = new Map(
    row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
  );
  const start = row.entry;
  const arrival = times.get(props.start);
  const release = props.end === undefined
    ? row.interval.end
    : times.get(props.end);
  const back = row.interval.end;
  if (arrival !== undefined && release !== undefined &&
      start < arrival && arrival <= release && release <= back) {
    // Ordered face-reach instants.
  } else return motionFailure("motion.reach", "timing", props.start, "ordered approach, dwell and release instants",
    "The face reach clock is incomplete or reversed.", [action, side]);
  const end = Math.min(back, row.interval.end);
  const rig = context.rigs.get(performer);
  const hand = `${side}Hand` as const;
  const handIndex = Index[hand];
  const elbowIndex = Index[`${side}LowerArm`];
  const shoulderIndex = Index[`${side}UpperArm`];
  if (!rig?.skeleton)
    return motionFailure("motion.reach", "reference", performer, "a measured human rig",
      "The face reach requires an articulated rig.", [action, side]);
  const entryOwner = context.base(performer, {
    filmSecond: start,
    side: prop && start > 0 ? "left" : "right",
  });
  const arrivalOwner = context.base(performer, { filmSecond: arrival });
  const exitOwner = context.base(performer, { filmSecond: end, side: "left" });
  if (!entryOwner?.bones || !arrivalOwner?.bones || !exitOwner?.bones)
    return motionFailure("motion.reach", "reference", performer, "measured entry, arrival and return postures",
      "The performer has no posed base for the face reach.", [action, side]);
  const regionLocal = rigSite(rig, arrivalOwner.bones, region);
  if (!regionLocal)
    return motionFailure("motion.reach", "reference", region, "a measured face region on the performer",
      "The target face region is absent from this rig.", [action, "region"]);

  const wristOf = (actor: Reader.ISubject): Frame | undefined => {
    const bone = actor.bones?.[handIndex];
    return bone && Rigid.prepareCompose(actor.root)(Rigid.bone(bone));
  };
  const fromWrist = wristOf(entryOwner);
  const toWrist = wristOf(exitOwner);
  if (!fromWrist || !toWrist)
    return motionFailure("motion.reach", "reference", performer, "measured entry and return wrists",
      "The reaching arm has no posed entry or return wrist.", [action, side]);

  const freeArm: IGoalTrack["freeArm"] = {
    arrival,
    release,
    base: (instant) => context.base(performer, instant),
  };
  const fit = rig.human ? prepareLimbFit(rig, `${side}Arm`) : null;
  const arrivalMiddle = arrivalOwner.bones[elbowIndex];
  const arrivalShoulder = arrivalOwner.bones[shoulderIndex];
  const arrivalBend = arrivalMiddle &&
    Rigid.preparePoint(arrivalOwner.root)(arrivalMiddle.worldPosition);
  const arrivalShoulderWorld = arrivalShoulder &&
    Rigid.preparePoint(arrivalOwner.root)(arrivalShoulder.worldPosition);
  const arrivalPose = arrivalOwner.motion?.pose ??
    { skeleton: rig.skeleton.id, root: null, joints: [] };
  const targetRegion = (owner: Reader.ISubject): Frame | undefined => {
    const local = owner.bones ? rigSite(rig, owner.bones, region) : undefined;
    return local ? Rigid.prepareCompose(owner.root)(local) : undefined;
  };
  const { share } = Sampling.prepareMinimumJerk();
  const blend = (a: Frame, b: Frame, fraction: number): Frame => {
    const u = share(Math.max(0, Math.min(1, fraction)));
    return {
      position: V.prepareLerp(a.position, b.position)(u),
      rotation: Q.prepareSlerp(a.rotation, b.rotation)(u),
    };
  };

  if (prop !== undefined) {
    const custody = context.custody?.find((item) => item.prop === prop && item.carrier === performer &&
      item.bone === hand && !item.moving && item.interval.start <= start && item.interval.end >= end);
    if (!custody)
      return motionFailure("motion.reach", "reference", prop, "a prop held by the reaching hand",
        "The hand does not hold the named prop during the face reach.", [action, "prop"]);
    const grip = rig.sites.get(side === "left" ? "gripLeft" : "gripRight");
    const propSites = context.props.sites.get(prop);
    const propAffordances = context.props.participants?.get(prop)?.affordances;
    const directed = propAffordances?.filter((a) => a.direction !== undefined);
    const candidates = props.site !== undefined
      ? propAffordances?.filter((a) => a.id === props.site)
      : directed?.length
        ? directed
        : propAffordances?.filter((a) => a.kind === "surface");
    if (props.site === undefined && candidates && candidates.length > 1)
      return motionFailure("motion.reach", "reference", prop, "one working site",
        "Several affordances can meet the region. Specify the working site.", [action, "site"]);
    const workingAffordance = candidates?.[0];
    const siteId = props.site ?? workingAffordance?.id;
    const working = siteId === undefined ? undefined : propSites?.get(siteId);
    const isSurfaceContact = props.oppose ||
      workingAffordance?.direction === "normal";
    if (!grip || grip.bone !== hand || !working)
      return motionFailure("motion.reach", "reference", prop, "a held prop with a measured working site",
        "The held prop lacks a declared working site.", [action, "prop"]);

    const wristToProp = Rigid.prepareCompose(grip.frame)(custody.frame);
    const wristToTip = Rigid.prepareCompose(wristToProp)(working);
    const enteredProp = Rigid.prepareCompose(fromWrist)(wristToProp);
    const regionAtArrival = targetRegion(arrivalOwner);
    if (!regionAtArrival)
      return motionFailure("motion.reach", "reference", region, "a posed face region at arrival",
        "The face region cannot be read at arrival.", [action, "region"]);

    const propViolation = (propRot: Frame["rotation"]): number => {
      if (!fit || !arrivalBend) return 0;
      const wristRot = Q.multiply(propRot, Q.inverse(wristToProp.rotation));
      const wristPos = V.subtract(
        regionAtArrival.position,
        Q.rotateVector(wristRot, wristToTip.position),
      );
      return limbFitViolation(
        fit(
          arrivalOwner.root,
          arrivalPose,
          arrivalOwner.bones!,
          {
            point: wristPos,
            rotation: wristRot,
            bend: arrivalBend,
            reach: "exact",
            contact: wristToTip.position,
          },
          action,
        ),
      );
    };
    const tryPropRot = (propRot: Frame["rotation"]): boolean => propViolation(propRot) ===
      0;
    const propAtArrival = (
      owner: Reader.ISubject,
      rotDelta: Frame["rotation"],
    ): Frame | undefined => {
      const reg = targetRegion(owner);
      if (!reg) return undefined;
      const propRot = Q.multiply(rotDelta, enteredProp.rotation);
      const wristRot = Q.multiply(propRot, Q.inverse(wristToProp.rotation));
      return {
        position: V.subtract(
          reg.position,
          Q.rotateVector(wristRot, wristToTip.position),
        ),
        rotation: wristRot,
      };
    };

    // Closed-form fast path first, then continuous 1D spin/yaw solve on the
    // declared contact freedom so feasibility never depends on the entered seed.
    let chosenDelta: Frame["rotation"] | undefined;
    const up = { x: 0, y: 1, z: 0 };
    if (isSurfaceContact) {
      const tipNormal = Q.rotateVector(working.rotation, up);
      const regionNormal = Q.rotateVector(regionAtArrival.rotation, up);
      const basePropRot = V.length(V.cross(tipNormal, up)) > 1e-6 && V.length(V.cross(regionNormal, up)) > 1e-6
        ? Rotation.aimPlane(tipNormal, up, V.scale(regionNormal, -1), up, 0)
        : Rigid.prepareParent(working)({
          position: regionAtArrival.position,
          rotation: Q.multiply(regionAtArrival.rotation, { x: 0, y: 0, z: 1, w: 0 }),
        }).rotation;
      if (tryPropRot(basePropRot)) {
        chosenDelta = Q.multiply(basePropRot, Q.inverse(enteredProp.rotation));
      } else {
        const spinAboutNormal = Q.prepareAxisAngle(V.normalize(regionNormal));
        const angle = solveContactSpin(-180, 180, 0, (deg) =>
          propViolation(Q.multiply(spinAboutNormal(deg), basePropRot)),
        );
        if (angle !== undefined) {
          const solvedRot = Q.multiply(spinAboutNormal(angle), basePropRot);
          chosenDelta = Q.multiply(solvedRot, Q.inverse(enteredProp.rotation));
        }
      }
    }
    if (!chosenDelta && tryPropRot(enteredProp.rotation))
      chosenDelta = Q.identity();
    const upYaw = Q.prepareAxisAngle(up);
    let preferredYaw = 0;
    if (!chosenDelta && (arrivalBend || arrivalShoulderWorld)) {
      const gripLen = V.length(grip.frame.position);
      if (gripLen > 1e-6) {
        const enteredWristRot = Q.multiply(
          enteredProp.rotation,
          Q.inverse(wristToProp.rotation),
        );
        const distalWorld = Q.rotateVector(
          enteredWristRot,
          V.scale(grip.frame.position, 1 / gripLen),
        );
        if (Math.hypot(distalWorld.x, distalWorld.z) > 1e-6) {
          const baseAngle = Math.atan2(distalWorld.x, distalWorld.z);
          for (const anchor of [arrivalBend, arrivalShoulderWorld]) {
            if (!anchor) continue;
            const forearmDir = V.subtract(regionAtArrival.position, anchor);
            if (Math.hypot(forearmDir.x, forearmDir.z) <= 1e-6) continue;
            const yaw = (Math.atan2(forearmDir.x, forearmDir.z) -
              baseAngle) /
              Q.DEG2RAD;
            preferredYaw = yaw;
            const delta = upYaw(yaw);
            if (tryPropRot(Q.multiply(delta, enteredProp.rotation))) {
              chosenDelta =
              delta;
              break;
            }
          }
        }
      }
    }
    if (!chosenDelta && !isSurfaceContact) {
      // Search the continuous 1D yaw circle about world +Y on the entered prop
      // attitude first, then upright the working surface +Y to world +Y when the
      // entered relaxed stance tilted the held vessel away from vertical.
      const enteredYaw = solveContactSpin(-180, 180, preferredYaw, (deg) =>
        propViolation(Q.multiply(upYaw(deg), enteredProp.rotation)),
      );
      if (enteredYaw !== undefined) {
        chosenDelta = upYaw(enteredYaw);
      } else {
        const enteredTipUp = Q.rotateVector(
          enteredProp.rotation,
          Q.rotateVector(working.rotation, up),
        );
        const levelTurn = V.length(enteredTipUp) > 1e-6
          ? Rotation.prepareShortestArcFrom(V.normalize(enteredTipUp))(up)
          : Q.identity();
        const leveledPropRot = Q.multiply(levelTurn, enteredProp.rotation);
        const leveledYaw = solveContactSpin(-180, 180, preferredYaw, (deg) =>
          propViolation(Q.multiply(upYaw(deg), leveledPropRot)),
        );
        if (leveledYaw !== undefined) {
          chosenDelta = Q.multiply(upYaw(leveledYaw), levelTurn);
        }
      }
    }
    if (!chosenDelta)
      return motionFailure("motion.reach", "reach", prop, "an admissible face presentation for the held prop",
        "The held prop cannot meet the face region within arm range.", [action, side],
        { termination: "exhausted", witness: { filmSecond: arrival, task: `reachFaceProp:${prop}` } });
    const finalDelta = chosenDelta;
    const arm: IGoalTrack = {
      performer, action, freeArm, held: prop, limb: `${side}Arm`, start, end,
      at(instant, owner) {
        const t = instant.filmSecond;
        if (t < start || t > end) return { success: true, value: null };
        const middle = owner.bones?.[elbowIndex];
        if (!middle) return motionFailure("motion.reach", "reference", performer, "a posed elbow",
          "The arm has no bend reference.", [action, side]);
        const bend = Rigid.preparePoint(owner.root)(middle.worldPosition);
        const goal = propAtArrival(owner, finalDelta);
        if (!goal) return motionFailure("motion.reach", "reference", region, "a live face region",
          "The face region disappeared during the reach.", [action, "region"]);
        let pose: Frame;
        if (t < arrival)
          pose = blend(fromWrist, goal, (t - start) / (arrival - start));
        else if (t <= release) pose = goal;
        else pose = release < end ? blend(goal, toWrist, (t - release) / (end - release)) : goal;
        return { success: true, value: {
          point: pose.position, rotation: pose.rotation, bend, reach: "exact", contact: wristToTip.position,
        } };
      },
    };
    return { success: true, value: { arm, contacts: [] } };
  }

  // Bare-hand face contact or mime.
  const siteName = handSite(side, surface);
  const site = rig.sites.get(siteName);
  let material: Frame | undefined;
  if (surface === "indexTip" && site?.bone === `${side}IndexDistal`) {
    const w = arrivalOwner.bones[handIndex];
    const tip = arrivalOwner.bones[Index[site.bone]];
    if (w && tip)
      material =
        Rigid.prepareRelative(Rigid.bone(w))(Rigid.prepareCompose(Rigid.bone(tip))(site.frame));
  } else if (site && site.bone === hand) material = site.frame;
  if (!material)
    return motionFailure("motion.reach", "reference", siteName, "a measured wrist-relative hand surface",
      "The face reach lacks its hand surface.", [action, side]);
  const toGoal = Rigid.prepareParent(material);
  const regionAtArrival = targetRegion(arrivalOwner);
  if (!regionAtArrival)
    return motionFailure("motion.reach", "reference", region, "a posed face region",
      "The face region is unavailable at arrival.", [action, "region"]);
  const wristAt = (reg: Frame, rot: Frame["rotation"]): Frame =>
    toGoal({ position: reg.position, rotation: Q.multiply(reg.rotation, rot) });
  // A point contact leaves the wrist attitude free. A surface also
  // constrains the normal and leaves only its in-plane rotation free.
  let spin: Frame["rotation"] | undefined;
  const spinViolation = (rot: Frame["rotation"]): number => {
    if (!fit || !arrivalBend) return 0;
    const wrist = wristAt(regionAtArrival, rot);
    return limbFitViolation(
      fit(
        arrivalOwner.root,
        arrivalPose,
        arrivalOwner.bones!,
        {
          point: wrist.position,
          rotation: wrist.rotation,
          bend: arrivalBend,
          reach: "exact",
          contact: material!.position,
        },
        action,
      ),
    );
  };
  const fitsSpin = (rot: Frame["rotation"]): boolean => spinViolation(rot) ===
    0;
  const pointContact = !props.oppose && site?.bone !== hand;
  if (pointContact && arrivalShoulder && arrivalMiddle) {
    // IK-Geo a3a1675e1f01 matlab/+subproblem/sp_3.m:1-27 and
    // +subproblem_setups/sp_3.m:3-32. With the wrist and digits held,
    // the elbow-to-material vector is the second link of the same hinge.
    const lower = `${side}LowerArm` as const;
    const joint = rig.skeleton.bones.find((item) => item.bone === lower);
    const flexion = (joint?.axes ?? Axes[lower])?.flexion;
    const wrist = arrivalOwner.bones[handIndex];
    if (joint && flexion && wrist) {
      const axis = Q.rotateVector(
        Q.multiply(arrivalShoulder.worldRotation, joint.rest.rotation),
        V.scale(flexion, Rest[lower]?.flexion?.sign ?? 1),
      );
      const tip = Rigid.preparePoint(Rigid.bone(wrist))(material.position);
      const first = V.subtract(
        arrivalMiddle.worldPosition,
        arrivalShoulder.worldPosition,
      );
      const second = V.subtract(tip, arrivalMiddle.worldPosition);
      const solver = prepareLimbIK(first, second, {
        axis,
        branch: 1,
        minimum: -Math.PI,
        maximum: Math.PI,
      });
      const solution = solver.success && solver.solve({
        point: V.subtract(regionLocal.position, arrivalShoulder.worldPosition),
        pole: first, twistRadians: 0, weight: 1,
      });
      if (
        solution &&
        solution.success &&
        !solution.limited &&
        solution.reachError === 0
      ) {
        const turn = Q.multiply(solution.upper, solution.lower);
        const surface = Q.multiply(
          Q.multiply(turn, wrist.worldRotation),
          material.rotation,
        );
        const relative = Q.multiply(Q.inverse(regionLocal.rotation), surface);
        if (fitsSpin(relative)) spin = relative;
      }
    }
  }
  const defaultSpin = { x: 0, y: 0, z: 1, w: 0 };
  if (!pointContact && fitsSpin(defaultSpin)) spin = defaultSpin;
  if (!pointContact && !spin) {
    // The opposed normal leaves one spin. Project the entering and returning
    // hand attitudes onto that circle before trying the measured tangents.
    const twist = Geometry.prepareSwingTwistComponent({ x: 0, y: 1, z: 0 });
    const regionInverse = Q.inverse(regionAtArrival.rotation);
    for (const wrist of [fromWrist, toWrist]) {
      const surface = Q.multiply(wrist.rotation, material.rotation);
      const delta = Q.multiply(
        Q.multiply(regionInverse, surface),
        Q.inverse(defaultSpin),
      );
      const turn = twist(delta);
      if (!turn) continue;
      const candidate = Q.multiply(turn, defaultSpin);
      if (fitsSpin(candidate)) {
        spin = candidate;
        break;
      }
    }
  }
  for (const anchor of [arrivalBend, arrivalShoulderWorld]) {
    if (pointContact || !anchor || spin) continue;
    const ray = V.subtract(regionAtArrival.position, anchor);
    const localRay = Q.rotateVector(Q.inverse(regionAtArrival.rotation), ray);
    const planar = { x: localRay.x, y: 0, z: localRay.z };
    if (V.length(planar) > 1e-6) {
      // Aim the measured wrist-to-contact ray down the approach, leaving
      // its normal opposed. The two tangents also cover a purely axial ray.
      const local = Q.rotateVector(
        Q.inverse(material.rotation),
        material.position,
      );
      const distal = { x: local.x, y: 0, z: local.z };
      const axes = [
        { x: 1, y: 0, z: 0 },
        { x: 0, y: 0, z: 1 },
      ];
      if (V.length(distal) > 0) axes.unshift(V.normalize(distal));
      for (const axis of [...axes, ...axes.map((axis) => V.scale(axis, -1))]) {
        const aligned = Rotation.aimPlane(
          { x: 0, y: 1, z: 0 },
          axis,
          { x: 0, y: -1, z: 0 },
          V.normalize(planar),
          0,
        );
        if (fitsSpin(aligned)) {
          spin = aligned;
          break;
        }
      }
    }
  }
  if (!pointContact && !spin) {
    // Solve the full continuous 1D spin circle about the opposed contact normal
    // so feasibility is independent of the entering posture seed.
    const normalSpin = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
    const solvedDeg = solveContactSpin(-180, 180, 0, (deg) =>
      spinViolation(Q.multiply(normalSpin(deg), defaultSpin)),
    );
    if (solvedDeg !== undefined)
      spin = Q.multiply(normalSpin(solvedDeg), defaultSpin);
  }
  if (!spin)
    return motionFailure("motion.reach", "reach", region, "an admissible hand contact on the face region",
      "The hand surface cannot meet the face region within arm range.", [action, side],
      { termination: "exhausted", witness: { filmSecond: arrival, task: `reachFaceHand:${region}` } });
  const finalSpin = spin;
  const arm: IGoalTrack = {
    performer, action, freeArm, limb: `${side}Arm`, start, end,
    at(instant, owner) {
      const t = instant.filmSecond;
      if (t < start || t > end) return { success: true, value: null };
      const middle = owner.bones?.[elbowIndex];
      if (!middle) return motionFailure("motion.reach", "reference", performer, "a posed elbow",
        "The arm has no bend reference.", [action, side]);
      const bend = Rigid.preparePoint(owner.root)(middle.worldPosition);
      const reg = targetRegion(owner);
      if (!reg) return motionFailure("motion.reach", "reference", region, "a live face region",
        "The face region is unavailable.", [action, "region"]);
      const goal = wristAt(reg, finalSpin);
      let pose: Frame;
      if (t < arrival)
        pose = blend(fromWrist, goal, (t - start) / (arrival - start));
      else if (t <= release) pose = goal;
      else pose = release < end ? blend(goal, toWrist, (t - release) / (end - release)) : goal;
      return { success: true, value: {
        point: pose.position, rotation: pose.rotation, bend, reach: "exact", contact: material!.position,
      } };
    },
  };
  const contacts: Reader.IContact[] = props.bearing && arrival < Math.min(release, end)
    ? [{
      performer, action, part: hand, kind: "bear", load: 0, counterpart: null,
      ...(surface === "palm" ? { region: side === "left" ? "palmLeft" as const : "palmRight" as const } : {}),
      start: arrival, end: Math.min(release, end),
      support: { kind: "person", subject: performer, type: "region", region },
    }] : [];
  return { success: true, value: { arm, contacts } };
}

interface IReachFace {
  readonly arm: IGoalTrack;
  readonly contacts: readonly Reader.IContact[];
}

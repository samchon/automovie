import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMath as MathOps,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryHumanoidRomOperations as Rom,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
  IAutoMovieMotionFrameTargetSite as Site,
} from "@automovie/interface";

import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { goalFrame } from "../human-goals/goalFrame";
import { footBend } from "../human-support/footBend";
import { pitchFoot } from "../human-support/pitchFoot";
import { supportSocket } from "../human-support/supportSocket";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import { rideMeets } from "./rideMeets";

export function rideFoot(
  context: IGoalContext,
  row: Reader.IAction,
  owner: Reader.ISubject,
  rig: IRig,
  side: AutoMovieHumanSide,
  name: string,
  target: Site | undefined,
  support: Reader.IContact["support"],
  mode: "seated" | "rigid" | "plane" | "live" | "ground",
  contacts: Reader.IContact[],
  goals: IGoalTrack[],
  checks: ((instant: Reader.IInstant, root: Frame) => boolean)[],
  plane?: Frame,
): Result<null, Finding, null> {
  const { performer, action, interval: { start, end } } = row;
  const part = side === "left" ? "leftFoot" : "rightFoot";
  const ankle = owner.bones?.[Index[part]];
  const socket = owner.bones && supportSocket(rig, owner.bones, part, name);
  if (!ankle || !socket) return motionFailure("motion.ride", "reference", name,
    "an entered ankle and measured contact socket", "The rider has no foot attachment.", [action, side]);
  const local: Frame = Rigid.prepareCompose(Rigid.bone(ankle))(socket);
  const entry: Frame = Rigid.prepareCompose(owner.root)(local);
  const found = target &&
    goalFrame(context, target, { filmSecond: start, side: "right" }, owner);
  if (found && !found.success) return found;
  const station: Frame | undefined = found?.value ?? plane;
  if (mode === "ground" && support.kind === "ground") {
    const ground: Frame = support.frame ??
      { position: { x: 0, y: support.height ?? 0, z: 0 }, rotation: Q.identity() };
    const receiving = support.point
      ? { ...ground, position: Rigid.preparePoint(ground)(support.point) }
      : ground;
    if (!rideMeets(entry, receiving, support.point === undefined))
      return motionFailure("motion.ride", "contact", name, "a measured sole on the inherited ground",
        "The prior plant does not match the entered foot.", [action, side]);
  }
  if (
    mode !== "ground" &&
    (!station ||
    (mode !== "seated" &&
    !rideMeets(entry, station, mode === "plane")))
  )
    return motionFailure("motion.ride", "contact", name, "an entered plant on the named surface",
      "The foot must arrive on the support before the ride.", [action, side]);
  contacts.push({ performer, action, start, end, part, kind: "plant", support, counterpart: mode === "seated" ? (target?.entity ?? null) : null,
    // Preserve material identity for subsequent rides. A bare ankle-local
    // point cannot distinguish a ball plant from a sole on the next span.
    socket: name === "ballLeft" || name === "ballRight" ? "ball" : { type: "point", point: socket.position } });
  if (mode === "rigid" && target) {
    checks.push((instant, root) => {
      const result = goalFrame(context, target, instant, owner);
      return result.success && rideMeets(Rigid.prepareCompose(root)(local), result.value);
    });
  } else if (mode === "seated" || mode === "live" || mode === "ground") {
    const parent = Rigid.prepareParent(socket);
    const knee = Index[side === "left" ? "leftLowerLeg" : "rightLowerLeg"];
    const hip = Index[side === "left" ? "leftUpperLeg" : "rightUpperLeg"];
    const top = owner.bones?.[hip], fold = owner.bones?.[knee];
    const pedal = rig.human && top && fold && (name === "ballLeft" || name === "ballRight")
      ? {
          thigh: V.distance(top.worldPosition, fold.worldPosition),
          shin: V.distance(fold.worldPosition, ankle.worldPosition),
        }
      : undefined;
    // Use the sagittal normal of the hip-to-ankle chord. It points
    // forward at the bottom of a pedal stroke and up at full extension.
    const up = { x: 0, y: 1, z: 0 };
    const alignment = mode === "seated" && station
      ? Q.multiply(
          MathOps.rotationBetween(
            Q.rotateVector(entry.rotation, { x: 0, y: -1, z: 0 }),
            Q.rotateVector(station.rotation, up),
          ),
          entry.rotation,
        )
      : entry.rotation;
    const orientation = station &&
      Q.multiply(Q.inverse(station.rotation), alignment);
    goals.push({ performer, action, start, end, limb: side === "left" ? "leftLeg" : "rightLeg",
      at(instant, rider) {
        const middle = rider.bones?.[knee];
        if (!middle) return motionFailure("motion.ride", "reference", name,
          "a measured bend plane", "Missing knee on the supported leg.", [action, side]);
        let contact: Frame = entry;
        if (target && orientation) {
          const live = goalFrame(context, target, instant, rider);
          if (!live.success) return live;
          contact = { position: live.value.position, rotation: Q.multiply(live.value.rotation, orientation) };
        }
        let goal: Frame = parent(contact);
        const upper = rider.bones?.[hip];
        let bend = Rigid.preparePoint(rider.root)(middle.worldPosition);
        if (mode === "seated" && upper) {
          const joint = Rigid.preparePoint(rider.root)(upper.worldPosition);
          // The ball bears on the pedal. The heel rises as the knee folds
          // over the top of the stroke instead of closing the ankle.
          if (pedal)
            goal = pitchFoot(joint, goal, pedal.thigh, pedal.shin, socket.position, Rom.ANKLE_DORSIFLEXION.unloaded);
          const axis = Q.rotateVector(rider.root.rotation, { x: 1, y: 0, z: 0 });
          const chord = V.subtract(goal.position, joint);
          const normal = V.cross(chord, axis);
          if (V.length(normal) > 0) bend = V.add(goal.position, normal);
          if (pedal)
            bend = footBend(joint, goal, pedal.thigh, pedal.shin, bend);
        }
        return { success: true, value: {
          point: goal.position, rotation: goal.rotation,
          bend,
          reach: "exact", planted: true, contact: socket.position,
          limits: [{ contact: socket.position, bound: Tolerance.FILM_SITE }],
        } };
      },
    });
  }
  return { success: true, value: null };
}

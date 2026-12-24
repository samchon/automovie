import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanGraspUse,
  IAutoMoviePose,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { wearSeatTurns } from "../human-dressing/wearSeatTurns";
import { limbFitViolation } from "../human-goals/limbFitViolation";
import { solveContactSpin } from "../human-goals/solveContactSpin";
import { motionFailure } from "../motion/motionFailure";
import { rigSite, type IRig } from "../performance/retainedRigs";
import type { CoupledGripManifold } from "./CoupledGripManifold";
import type { ICoupledGripKey } from "./ICoupledGripKey";
import type { ICustodyAction } from "./ICustodyAction";
import type { IFrameKey } from "./IFrameKey";
import { handleWraps } from "./handleWraps";
import { solveCoupledGrip } from "./solveCoupledGrip";
import { transverseWrap } from "./transverseWrap";

/** Choose one rigid attachment admissible both at closure and in use. */
export function prepareUseHandle(
  rig: IRig, owner: Reader.ISubject, side: AutoMovieHumanSide, action: string,
  entry: Frame, handle: Frame, grip: Frame, tip: Frame | undefined,
  use: IAutoMovieMotionHumanGraspUse.IUse, symmetry: "round" | "half" | "none" | undefined,
  diameter: number | null | undefined,
  keys?: readonly IFrameKey[],
  context?: ICustodyAction,
  extraFrames?: readonly IFrameKey[],
): IAutoMovieResult<{
  handle: Frame;
  pose: IAutoMoviePose;
  poses: IAutoMoviePose[];
  solvedSpins?: ReadonlyMap<object, number>;
  swivelDeg?: number;
}, IAutoMovieCompilerFinding, null> {
  const { bones, root } = owner;
  const shoulder = bones?.[Index[`${side}UpperArm`]]?.worldPosition;
  const elbow = bones?.[Index[`${side}LowerArm`]]?.worldPosition;
  const hand = bones?.[Index[`${side}Hand`]];
  if (!tip || V.distance(tip.position, handle.position) <= 0)
    return motionFailure("motion.custody", "affordance", use.tip, "a working point distinct from the handle",
      "The tool has no measured line of use.", ["use", "tip"],
      { termination: "missingEvidence", witness: { task: `useHandle:${use.tip}` } });
  if (symmetry && diameter !== undefined && diameter !== null && diameter > 0) {
    // Valid handle symmetry and positive diameter.
  } else return motionFailure("motion.custody", "affordance", use.tip, "a handle with symmetry and diameter",
    "The gripping surface cannot be placed.", ["target"],
    { termination: "missingEvidence", witness: { task: `useHandle:${use.tip}` } });
  const fit = prepareLimbFit(rig, `${side}Arm`);
  if (!fit || !bones || !rig.skeleton || !shoulder || !elbow || !hand)
    return motionFailure("motion.custody", "service", use.line, "a measured arm presenting a tool",
      "The requested presentation needs another placement law.", ["use"]);
  const at = typeof use.at === "object"
    ? (use.at.region ?? use.at.type)
    : use.at;
  const place = at && at !== "ahead" ? rigSite(rig, bones, at) : undefined;
  if (
    (at &&
    at !== "ahead" &&
    !place) ||
    ((use.line === "worn" ||
    use.line === "along") &&
    !place)
  )
    return motionFailure("motion.custody", "reference", at ?? "worn", "a measured use site on the wearer",
      "The presentation site is unavailable.", ["use", "at"]);
  const up = { x: 0, y: 1, z: 0 };
  const ahead = { x: 0, y: 0, z: 1 };
  const level = place ? V.scale(ahead, -1) : ahead;
  const direction = use.line === "forearm"
    ? level
    : use.line === "square"
      ? up
      : use.line === "oblique"
        ? V.normalize(V.add(level, up))
        : { x: side === "right" ? 1 : -1, y: 0, z: 0 };
  const shaft = V.normalize(V.subtract(tip.position, handle.position));
  const pose = owner.motion?.pose ??
    { skeleton: rig.skeleton.id, root: null, joints: [] };
  const toWorld = Rigid.prepareCompose(root);
  const point = Rigid.preparePoint(root);
  const joint = Rigid.prepareParent(grip);
  const upper = V.distance(elbow, shoulder);
  const lower = V.distance(hand.worldPosition, elbow);
  // A right angle presents the forearm horizontally ahead of the shoulder.
  // Its two offsets are the measured bone lengths of this performer.
  const bend = V.addScaled(shoulder, up, -upper);
  const presented = V.addScaled(bend, ahead, lower);
  const forearm = V.normalize(V.subtract(hand.worldPosition, elbow));
  const neutral = Q.multiply(
    Rotation.prepareShortestArcFrom(forearm)(ahead),
    hand.worldRotation,
  );
  const close = Rigid.prepareCompose(entry);
  const axis = Rigid.prepareRelative(close(handle))({
    position: point(shoulder),
    rotation: root.rotation,
  }).position;
  const roll = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const turn = symmetry === "round"
    ? Math.atan2(axis.z, axis.y) / Q.DEG2RAD
    : 0;
  // Strictly respect declared handle symmetry: no off-axis roll on symmetry: "none".
  const rotations = symmetry === "none"
    ? [0]
    : symmetry === "round"
      ? [turn, turn + 180, turn + 90, turn - 90]
      : [0, 180];
  const approach = Rigid.prepareCompose(handle);
  const pole = point(elbow);
  const usePole = point(bend);
  const shoulderWorld = point(shoulder);
  const entered = V.subtract(pole, shoulderWorld);
  const elbowIndex = Index[`${side}LowerArm`];
  const stageFrames = keys && context
    ? keys.filter(({ time }) => time <= context.row.interval.end).map(
        ({ time, pose: frame, carrySocket }, index) => ({
          place: Rigid.prepareCompose(frame),
          carrySocket,
          actor: index === 0
            ? owner
            : context.base(owner.id, { filmSecond: time, side: "left" }),
        }),
      )
    : undefined;
  const placeNormal = place && Q.rotateVector(place.rotation, up);
  const opposedPlace = place &&
    { position: place.position, rotation: Q.multiply(place.rotation, { x: 0, y: 0, z: 1, w: 0 }) };
  const acrossProp = use.line === "across" && place && opposedPlace && placeNormal ? (() => {
    const tipNormal = Q.rotateVector(tip.rotation, up);
    if (V.length(V.cross(tipNormal, up)) > 1e-6) {
      const propRot = Rotation.aimPlane(tipNormal, up, V.scale(placeNormal, -1), up, 0);
      return { position: V.subtract(place.position, Q.rotateVector(propRot, tip.position)), rotation: propRot };
    }
    return Rigid.prepareParent(tip)(opposedPlace);
  })() : undefined;
  // The handle runs along local X. A transverse wrap puts that axis
  // across the hand (grip Z). For a round shaft presented in line with
  // the forearm, also try a lengthwise hold (grip X). For a fixed handle
  // (symmetry: "none"), test the 4 cardinal palm-inward wraps plus the
  // closed-form forearm-aligned tangent wraps at closure, use and carry.
  const transverse = [transverseWrap(1), transverseWrap(-1)];
  const axial = [
    { x: 1, y: 0, z: 0, w: 0 },
    { x: 0, y: 0, z: 1, w: 0 },
  ];
  const wraps = symmetry === "round" && use.line === "forearm"
    ? [...axial, ...transverse]
    : symmetry === "none"
      ? (() => {
        const identityHandle: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };
        const baseWraps = handleWraps(side, identityHandle, {
          world: close(handle), elbow: pole,
        }).map(({ rotation }) => rotation);
        if (acrossProp) {
          const useHandleWorld = toWorld(Rigid.prepareCompose(acrossProp)(handle));
          for (
            const frame of
            handleWraps(side, identityHandle, { world: useHandleWorld, elbow: usePole }).slice(4)
          )
            baseWraps.push(frame.rotation);
          // Closed-form midpoint between the closure and presentation forearm rays
          // in the handle's tangent plane (strictly 0° normal error, 0 mm offset).
          const rayA = Q.rotateVector(Q.inverse(close(handle).rotation), V.subtract(close(handle).position, pole));
          const rayB = Q.rotateVector(Q.inverse(useHandleWorld.rotation), V.subtract(useHandleWorld.position, usePole));
          const pA = { x: rayA.x, y: 0, z: rayA.z };
          const pB = { x: rayB.x, y: 0, z: rayB.z };
          if (V.length(pA) > 1e-6 && V.length(pB) > 1e-6) {
            const mid = V.add(V.normalize(pA), V.normalize(pB));
            if (V.length(mid) > 1e-6) {
              const handAxis = { x: side === "right" ? 1 : -1, y: 0, z: 0 };
              baseWraps.push(Rotation.aimPlane({ x: 0, y: 1, z: 0 }, handAxis, { x: 0, y: -1, z: 0 }, V.normalize(mid), 0));
            }
          }
        }
        if (stageFrames && stageFrames.length > 1) {
          const last = stageFrames.at(-1)!;
          const lastElbow = last.actor?.bones?.[elbowIndex]
            ? Rigid.preparePoint(last.actor.root)(last.actor.bones[elbowIndex]!.worldPosition)
            : pole;
          for (
            const frame of
            handleWraps(side, identityHandle, { world: last.place(handle), elbow: lastElbow }).slice(4)
          )
            baseWraps.push(frame.rotation);
        }
        return baseWraps;
      })()
      : transverse;
  const extras = context && extraFrames?.length
    ? extraFrames.map(({ time, pose: frame, carrySocket, spin, opening }) => ({
        time,
        place: Rigid.prepareCompose(frame),
        spin,
        opening,
        carrySocket,
        actor: context.base(owner.id, { filmSecond: time, side: "left" }) ?? context.base(owner.id, { filmSecond: time }),
      }))
    : [];
  if (symmetry === "round") {
    // The wrist centre is offset from the palm's contact radius. Project
    // that offset and the shoulder onto the cross section of the handle.
    // The bisector shares roll between closure and the ends of a twist.
    const aims = [turn];
    for (const stage of [...(stageFrames?.slice(1) ?? []), ...extras]) {
      const upper = stage.actor?.bones?.[Index[`${side}UpperArm`]];
      if (!upper || !stage.actor || stage.carrySocket) continue;
      const world = stage.place(handle);
      const delta = V.subtract(
        Rigid.preparePoint(stage.actor.root)(upper.worldPosition),
        world.position,
      );
      const local = Q.rotateVector(Q.inverse(world.rotation), delta);
      if (Math.hypot(local.y, local.z) > 0)
        aims.push(Math.atan2(local.z, local.y) / Q.DEG2RAD);
    }
    const ends = aims.length;
    for (let i = 1; i < ends; ++i) {
      for (const from of new Set([aims[0]!, aims[i - 1]!])) {
        const delta = (aims[i]! - from) * Q.DEG2RAD;
        aims.push(
          from + Math.atan2(Math.sin(delta), Math.cos(delta)) / (2 * Q.DEG2RAD),
        );
      }
    }
    const angles = new Set(rotations);
    for (const rotation of wraps) {
      const offset = joint({
        position: { x: 0, y: diameter / 2, z: 0 },
        rotation,
      }).position;
      const phase = Math.atan2(offset.z, offset.y) / Q.DEG2RAD;
      for (const aim of aims) {
        angles.add(aim - phase);
        angles.add(aim - phase + 180);
      }
    }
    rotations.splice(0, rotations.length, ...angles);
  }
  let presentations = 0, closures = 0, carries = 0;
  for (const angle of rotations) {
    const spin = roll(angle);
    const position = Q.rotateVector(spin, { x: 0, y: diameter / 2, z: 0 });
    for (const wrap of wraps) {
      const rotation = Q.multiply(spin, wrap);
      const attachment = approach({ position, rotation });
      const wrist = joint(close(attachment));
      if (V.distance(shoulderWorld, wrist.position) > upper + lower) continue;
      let reachesUse = false;
      if (use.line === "worn" && opposedPlace) {
        const seats = [opposedPlace];
        if (use.round)
          seats.push(...wearSeatTurns(opposedPlace, Rigid.prepareRelative(tip)(attachment).position, shoulder, true));
        for (const seat of seats) {
          const propAtWear = Rigid.prepareParent(tip)(seat);
          const key = toWorld(
            joint(Rigid.prepareCompose(propAtWear)(attachment)),
          );
          if (
            fit(
              root,
              pose,
              bones,
              {
                rotation: key.rotation,
                point: key.position,
                bend: usePole,
                reach: "exact",
              },
              action,
            ).success
          ) {
            reachesUse = true;
            break;
          }
        }
      } else {
        const relative = Rigid.prepareCompose(grip)(Rigid.inverse(attachment));
        const working = Rigid.prepareCompose(relative)(tip);
        const line = Q.rotateVector(relative.rotation, shaft);
        const normal = Q.rotateVector(working.rotation, up);
        // A surface stroke constrains the working normal. Other uses constrain
        // the handle-to-tip ray. Only rotation around that axis remains free.
        const along = use.line === "along";
        const localAxis = along ? normal : line;
        const worldAxis = along ? V.scale(placeNormal!, -1) : direction;
        const aligned = Q.multiply(
          Rotation.prepareShortestArcFrom(Q.rotateVector(neutral, localAxis))(
            worldAxis,
          ),
          neutral,
        );
        const orientations = [aligned];
        if (place) {
          // Match a second measured ray in the plane normal to the constrained
          // axis. A degenerate projection supplies no further roll information.
          const aim = (local: Frame["position"], target: Frame["position"]) => {
            if (
              V.length(V.cross(localAxis, local)) > 1e-6 &&
              V.length(V.cross(worldAxis, target)) > 1e-6
            )
              orientations.push(Rotation.aimPlane(localAxis, local, worldAxis, target, 0));
          };
          if (!along && placeNormal) aim(normal, V.scale(placeNormal, -1));
          for (const anchor of [bend, shoulder])
            aim(working.position, V.subtract(place.position, anchor));

          const enteredLocal = Q.multiply(
            Q.inverse(root.rotation),
            wrist.rotation,
          );
          aim(working.position, Q.rotateVector(enteredLocal, working.position));
        }
        for (const orientation of orientations) {
          const target = place
            ? V.subtract(
                place.position,
                Q.rotateVector(orientation, working.position),
              )
            : presented;
          const key = toWorld({ position: target, rotation: orientation });
          if (fit(
            root,
            pose,
            bones,
            {
              rotation: key.rotation,
              point: key.position,
              bend: usePole,
              reach: "exact",
              contact: working.position,
            },
            action,
          ).success) {
            reachesUse = true;
            break;
          }
        }
      }
      if (!reachesUse) continue;
      ++presentations;
      // At full extension the entered elbow may lie on the goal ray.
      // In that case retain the bend plane of the presentation.
      const ray = V.subtract(wrist.position, shoulderWorld);
      const closurePole = V.length(V.cross(ray, entered)) > 0 ? pole : usePole;
      const closure = fit(
        root,
        pose,
        bones,
        {
          point: wrist.position,
          rotation: wrist.rotation,
          bend: closurePole,
          reach: "exact",
          contact: grip.position,
        },
        action,
      );
      if (!closure.success) continue;
      ++closures;
      const poses: IAutoMoviePose[] = [closure.value.pose];
      let valid = true;
      for (const stage of stageFrames?.slice(1) ?? []) {
        const { actor } = stage;
        const middle = actor?.bones?.[elbowIndex];
        if (!actor?.bones || !middle) {
          valid = false;
          break;
        }
        const stageWrist = joint(stage.carrySocket ?? stage.place(attachment));
        const result = fit(
          actor.root,
          actor.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] },
          actor.bones,
          {
            point: stageWrist.position,
            rotation: stageWrist.rotation,
            reach: "exact",
            bend: Rigid.preparePoint(actor.root)(middle.worldPosition),
            contact: grip.position,
          },
          action,
        );
        if (!result.success) {
          valid = false;
          break;
        }
        poses.push(result.value.pose);
      }
      if (!valid) continue;
      ++carries;
      let solvedSpins: Map<object, number> | undefined;
      for (
        const { place: extraPlace, actor, carrySocket, spin, opening } of
        extras
      ) {
        const middle = actor?.bones?.[elbowIndex];
        if (!actor?.bones || !middle) {
          valid = false;
          break;
        }
        if (spin) {
          const bones = actor.bones;
          const bend = Rigid.preparePoint(actor.root)(middle.worldPosition);
          const base = actor.motion?.pose ??
            { skeleton: rig.skeleton.id, root: null, joints: [] };
          const chosen = solveContactSpin(spin.from, spin.to, spin.bias, (
            angle,
          ) => {
            let worst = 0;
            for (const frame of spin.poses(angle)) {
              const wrist = joint(Rigid.prepareCompose(frame)(attachment));
              worst = Math.max(worst, limbFitViolation(fit(actor.root, base, bones, {
                point: wrist.position, rotation: wrist.rotation, reach: "exact", bend, contact: grip.position,
              }, action)));
            }
            return worst;
          });
          if (chosen === undefined) {
            valid = false;
            break;
          }
          if (spin.stage) {
            solvedSpins ??= new Map();
            solvedSpins.set(spin.stage, chosen);
          }
          continue;
        }
        if (opening) {
          const bones = actor.bones;
          const bend = Rigid.preparePoint(actor.root)(middle.worldPosition);
          const base = actor.motion?.pose ??
            { skeleton: rig.skeleton.id, root: null, joints: [] };
          const midDeg = (opening.minDeg + opening.maxDeg) / 2;
          const chosen = solveContactSpin(opening.minDeg, opening.maxDeg, midDeg, (
            deg,
          ) => {
            let worst = 0;
            for (const frame of opening.posesAt(deg)) {
              const wrist = joint(Rigid.prepareCompose(frame)(attachment));
              worst = Math.max(worst, limbFitViolation(fit(actor.root, base, bones, {
                point: wrist.position, rotation: wrist.rotation, reach: "exact", bend, contact: grip.position,
              }, action)));
            }
            return worst;
          });
          if (chosen === undefined) {
            valid = false;
            break;
          }
          if (opening.stage) {
            solvedSpins ??= new Map();
            solvedSpins.set(opening.stage, chosen);
          }
          continue;
        }
        const extraWrist = joint(carrySocket ?? extraPlace(attachment));
        if (!fit(
          actor.root,
          actor.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] },
          actor.bones,
          {
            point: extraWrist.position,
            rotation: extraWrist.rotation,
            reach: "exact",
            bend: Rigid.preparePoint(actor.root)(middle.worldPosition),
            contact: grip.position,
          },
          action,
        ).success) {
          valid = false;
          break;
        }
      }
      if (valid)
        return { success: true, value: { handle: attachment, pose: closure.value.pose, poses, solvedSpins } };
    }
  }
  // Stage 1: Coupled G1 projected LM over declared attachment manifold,
  // continuous presentation roll gamma, bounded downstream spins/openings,
  // and per-key elbow swivel.
  const manifold: CoupledGripManifold = symmetry === "round"
    ? { kind: "round", diameter, includeAxial: use.line === "forearm" }
    : symmetry === "half"
      ? { kind: "half", diameter }
      : {
        kind: "opposed",
        side,
        baseRotation: handleWraps(side, { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() })[0]!.rotation,
        diameter,
      };
  const liftKeys: ICoupledGripKey[] = stageFrames && stageFrames.length > 0
    ? stageFrames.filter((s) => s.actor !== undefined).map((s, idx) => ({
        time: keys?.[idx]?.time ?? context?.row.entry ?? 0,
        actor: s.actor!,
        place: s.place,
        carrySocket: s.carrySocket,
      }))
    : [
        {
          time: context?.row.entry ?? 0,
          actor: owner,
          place: close,
        },
      ];
  const coupledKeys: ICoupledGripKey[] = [
    ...liftKeys,
    ...extras.filter((e) => e.actor !== undefined).map((e) => ({
      time: e.time,
      actor: e.actor!,
      place: e.place,
      carrySocket: e.carrySocket,
      spin: e.spin,
      opening: e.opening,
    })),
  ];

  const coupled = solveCoupledGrip({
    rig,
    side,
    action,
    grip,
    handle,
    manifold,
    keys: coupledKeys,
    liftKeyCount: liftKeys.length,
    checkSelfCollision: false,
    presentation: {
      actor: owner,
      wristAt(attachment: Frame, gammaDeg: number) {
        if (use.line === "worn" && opposedPlace) {
          const seatRot = use.round && placeNormal
            ? Q.multiply(
                Q.prepareAxisAngle(V.normalize(placeNormal))(gammaDeg),
                opposedPlace.rotation,
              )
            : opposedPlace.rotation;
          const seat: Frame = {
            position: opposedPlace.position,
            rotation: seatRot,
          };
          const propAtWear = Rigid.prepareParent(tip)(seat);
          return {
            wrist: toWorld(joint(Rigid.prepareCompose(propAtWear)(attachment))),
            contact: grip.position,
          };
        }
        const relative = Rigid.prepareCompose(grip)(Rigid.inverse(attachment));
        const working = Rigid.prepareCompose(relative)(tip);
        const line = Q.rotateVector(relative.rotation, shaft);
        const normal = Q.rotateVector(working.rotation, up);
        const along = use.line === "along";
        const localAxis = along ? normal : line;
        const worldAxis = along ? V.scale(placeNormal!, -1) : direction;
        const aligned = Q.multiply(
          Rotation.prepareShortestArcFrom(Q.rotateVector(neutral, localAxis))(
            worldAxis,
          ),
          neutral,
        );
        const rolled = Q.multiply(
          Q.prepareAxisAngle(V.normalize(worldAxis))(gammaDeg),
          aligned,
        );
        const target = place
          ? V.subtract(place.position, Q.rotateVector(rolled, working.position))
          : presented;
        return {
          wrist: toWorld({ position: target, rotation: rolled }),
          contact: working.position,
        };
      },
    },
  });
  if (coupled.status === "admitted") {
    return {
      success: true,
      value: {
        handle: coupled.handle,
        pose: coupled.poses[0]!,
        poses: coupled.poses,
        ...(coupled.solvedSpins ? { solvedSpins: coupled.solvedSpins } : {}),
        ...(coupled.swivelDeg !== undefined ? { swivelDeg: coupled.swivelDeg } : {}),
      },
    };
  }
  if (coupled.status === "missingEvidence") {
    return motionFailure(
      "motion.custody",
      "reference",
      coupled.target,
      "complete articulated bones for tool presentation",
      coupled.reason,
      ["use"],
      {
        termination: "missingEvidence",
        witness: { task: `useHandle:${use.line}` },
      },
    );
  }
  return motionFailure(
    "motion.custody",
    "reach",
    use.tip,
    "one grasp reaching both closure and presentation",
    `No shared grip for ${use.line} use (${presentations} presentations, ${closures} closures, ${carries} carries, ${extras.length} subsequent targets; ${coupled.reason}).`,
    ["use"],
    { termination: coupled.termination, witness: coupled.witness },
  );
}

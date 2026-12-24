import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBearing as Bearing,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { motionFailure } from "../motion/motionFailure";
import { rigSite, type IRig } from "../performance/retainedRigs";
import { alignBearing } from "./alignBearing";

interface IPartner {
  rig: IRig;
  source: Reader.ISubject;
  row: Reader.IAction;
}

interface IHeld {
  root: Frame;
  pose: IAutoMoviePose;
  bones: IAutoMovieResolvedBones;
}

const up = { x: 0, y: 1, z: 0 };
const forward = { x: 0, y: 0, z: 1 };

/** Fit both roles against the same posed material frames before either is published. */
export function bearingPose(
  bearer: IPartner,
  borne: IPartner,
  key: Bearing.ICoupleKey,
  start: number,
  end: number,
  contacts: Reader.IContact[],
  from: number = start,
  to: number = end,
): IAutoMovieResult<{ bearer: IHeld; borne: IHeld }, IAutoMovieCompilerFinding, null> {
  const fail = (reason: string) => motionFailure(
    "motion.bearPerson",
    "contact",
    borne.source.id,
    "measured opposing surfaces and reachable holds",
    reason,
  );
  const { rests, on } = key;
  if (!rests || !on || key.ground || key.straddles || key.rise)
    return fail("This bearing requires a separate seat, floor or raised grip solution.");
  if (
    !bearer.rig.skeleton ||
    !borne.rig.skeleton ||
    !borne.rig.resolve ||
    !bearer.source.bones
  )
    return fail("The participants lack articulated skeletons.");
  const first = bearer.source.motion?.pose ??
    { skeleton: bearer.rig.skeleton.id, root: null, joints: [] };
  const second = borne.source.motion?.pose ??
    { skeleton: borne.rig.skeleton.id, root: null, joints: [] };
  const angles = new Map(second.joints.map((j) => [j.bone, j]));
  for (const [i, side] of (["left", "right"] as const).entries()) {
    const [hip, knee, spread] = key.legs;
    angles.set(`${side}UpperLeg`, {
      bone: `${side}UpperLeg`,
      flexion: hip,
      abduction: spread,
      twist: 0,
    });
    angles.set(`${side}LowerLeg`, {
      bone: `${side}LowerLeg`,
      flexion: knee,
      abduction: 0,
      twist: 0,
    });
    const [shoulder, raise, elbow] = key.arms?.[i] ?? [0, 0, 0];
    angles.set(`${side}UpperArm`, {
      bone: `${side}UpperArm`,
      flexion: shoulder,
      abduction: raise,
      twist: 0,
    });
    angles.set(`${side}LowerArm`, {
      bone: `${side}LowerArm`,
      flexion: elbow,
      abduction: 0,
      twist: 0,
    });
  }
  const pose = { ...second, joints: [...angles.values()] };
  const skeleton = borne.rig.resolve(pose);
  const anchor = rigSite(bearer.rig, bearer.source.bones, on);
  const socket = rigSite(borne.rig, skeleton, rests);
  if (!anchor || !socket)
    return fail("The resting region or its receiving surface is missing.");
  const base = bearer.source.root;
  const tip = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(key.pitch);
  const center = Rigid.preparePoint(base)(anchor.position);
  const firstBody = {
    ...bearer,
    pose: first,
    root: base,
    bones: bearer.source.bones,
  };
  interface IArmChoice {
    readonly pose: IAutoMoviePose;
    readonly bones: IAutoMovieResolvedBones;
  }
  interface IHoldSpec {
    readonly owner: 0 | 1;
    readonly side: "left" | "right";
    readonly region: AutoMovieHumanoidRegion;
  }
  function candidates(
    owner: typeof firstBody, other: typeof firstBody, side: "left" | "right", region: AutoMovieHumanoidRegion,
  ): IAutoMovieResult<IArmChoice[], IAutoMovieCompilerFinding, null> {
    const palm = side === "left" ? "palmLeft" : "palmRight";
    const station = rigSite(other.rig, other.bones, region);
    const hand = owner.rig.sites.get(palm);
    const shoulder = owner.bones[Index[`${side}UpperArm`]];
    const elbow = owner.bones[Index[`${side}LowerArm`]];
    const fit = prepareLimbFit(owner.rig, `${side}Arm`);
    if (!station || hand?.bone !== `${side}Hand` || !shoulder || !elbow || !fit)
      return fail("A palm or its partner region has no articulated carrier.");
    const target = Rigid.prepareCompose(other.root)(station);
    const normal = Q.rotateVector(target.rotation, up);
    const world = Rigid.preparePoint(owner.root);
    const joint = world(shoulder.worldPosition);
    const reach = V.subtract(target.position, joint);
    const fingers = V.subtract(reach, V.scale(normal, V.dot(normal, reach)));
    const direction = V.length(fingers)
      ? fingers
      : Q.rotateVector(target.rotation, forward);
    const aligned = Rotation.aimPlane(
      up,
      forward,
      V.scale(normal, -1),
      direction,
      0,
    );
    const wrist = Rigid.prepareParent(hand.frame);
    const spinTurn = Q.prepareAxisAngle(normal);
    const resting = world(elbow.worldPosition);
    const upperSpan = V.distance(shoulder.worldPosition, elbow.worldPosition);
    const forwardWorld = Q.rotateVector(owner.root.rotation, forward);
    const bends = [
      resting,
      V.add(
        V.addScaled(joint, up, -upperSpan),
        V.scale(forwardWorld, upperSpan),
      ),
    ];
    const choices: IArmChoice[] = [];
    let failure: IAutoMovieResult<never, IAutoMovieCompilerFinding, null> | undefined;
    // The station fixes the palm normal. Seed alignBearing with the proximal
    // tangent branch first and its reversed branch second; alignBearing then
    // optimizes the continuous arm, trunk and torso yaw/pitch/roll jointly.
    for (const spin of [0, 180]) {
      const goal = wrist({
        position: target.position,
        rotation: Q.multiply(spinTurn(spin), aligned),
      });
      for (const bend of bends) {
        const fitted = fit(
          owner.root,
          owner.pose,
          owner.bones,
          {
            point: goal.position,
            rotation: goal.rotation,
            bend,
            contact: hand.frame.position,
            reach: "exact",
          },
          owner.row.action,
        );
        if (!fitted.success) {
          failure ??= { success: false, value: null, errors: fitted.errors };
          continue;
        }
        choices.push({ pose: fitted.value.pose, bones: fitted.value.bones });
        break;
      }
    }
    if (!choices.length)
      return failure ??
      fail("The hand cannot reach the partner region.");
    return { success: true, value: choices };
  }
  const holds: IHoldSpec[] = [];
  for (const [i, side] of (["left", "right"] as const).entries()) {
    const cling = key.clings[i];
    if (cling) holds.push({ owner: 1, side, region: cling });
  }
  for (const [i, side] of (["left", "right"] as const).entries()) {
    const grip = key.holds[i];
    if (!grip) continue;
    if (
      grip.grips.type !== "borne" ||
      grip.fingers ||
      (grip.shape &&
      grip.shape !== "flat")
    )
      return fail("A linked hand seat or prescribed hand attitude needs another grip fit.");
    holds.push({ owner: 0, side, region: grip.grips.region });
  }
  const planned: Reader.IContact[] = [
    {
      performer: borne.source.id,
      action: borne.row.action,
      start: from,
      end: to,
      kind: "bear",
      region: rests,
      part: "chest",
      counterpart: bearer.source.id,
      support: {
        kind: "person",
        subject: bearer.source.id,
        type: "region",
        region: on,
      },
    },
  ];
  if (
    borne.row.exitBase === "standing" &&
    borne.rig.parents.has("leftFoot") &&
    borne.rig.parents.has("rightFoot")
  ) {
    const ground = {
      kind: "ground" as const,
      height: borne.source.root.position.y,
    };
    for (const part of ["leftFoot", "rightFoot"] as const)
      planned.push({ performer: borne.source.id, action: borne.row.action, start: to, end: to,
        kind: "plant", part, counterpart: null, support: ground });
  }
  for (const spec of holds) {
    const owner = spec.owner === 0 ? firstBody : borne;
    const other = spec.owner === 0 ? borne : firstBody;
    const palm = spec.side === "left" ? "palmLeft" : "palmRight";
    planned.push({
      performer: owner.source.id,
      action: owner.row.action,
      start,
      end,
      part: `${spec.side}Hand`,
      region: palm,
      kind: "grip",
      counterpart: other.source.id,
      support: {
        kind: "person",
        subject: other.source.id,
        type: "region",
        region: spec.region,
      },
    });
  }
  let bestFailure: IAutoMovieResult<{ bearer: IHeld; borne: IHeld }, IAutoMovieCompilerFinding, null> | undefined;
  let bestDepth = Infinity;
  // Start from the authored bearing heading; alignBearing optimizes continuous
  // pitch, roll, yaw and arm/trunk joints jointly over both bodies.
  const turn = Q.prepareAxisAngle(up)(key.turn);
  const rotation = Q.multiply(base.rotation, Q.multiply(turn, tip));
  const root = {
    rotation,
    position: V.subtract(center, Q.rotateVector(rotation, socket.position)),
  };
  const secondBody = { ...borne, pose, root, bones: skeleton };
  const branches: IArmChoice[][] = [];
  for (const spec of holds) {
    const owner = spec.owner === 0 ? firstBody : secondBody;
    const other = spec.owner === 0 ? secondBody : firstBody;
    const list = candidates(owner, other, spec.side, spec.region);
    if (!list.success)
      return { success: false, value: null, errors: list.errors };
    branches.push(list.value);
  }
  const totalAttempts = holds.length
    ? branches.reduce((n, list) => n * list.length, 1)
    : 1;
  const tried: number[] = holds.map(() => 0);
  for (let attempt = 0; attempt < totalAttempts; ++attempt) {
    let rem = attempt;
    for (let h = 0; h < holds.length; ++h) {
      const len = branches[h]!.length;
      tried[h] = rem % len;
      rem = Math.floor(rem / len);
    }
    const bodies: [typeof firstBody, typeof secondBody] = [
      {
        ...firstBody,
        pose: { ...firstBody.pose, joints: [...firstBody.pose.joints] },
      },
      {
        ...secondBody,
        pose: { ...secondBody.pose, joints: [...secondBody.pose.joints] },
      },
    ];
    for (const [h, spec] of holds.entries()) {
      const body = bodies[spec.owner];
      const choice = branches[h]![tried[h]!]!;
      const merged = new Map(body.pose.joints.map((j) => [j.bone, j]));
      const prefix = spec.side;
      for (const j of choice.pose.joints)
        if (j.bone.startsWith(prefix)) merged.set(j.bone, j);
      const nextPose: IAutoMoviePose = {
        ...body.pose,
        joints: [...merged.values()],
      };
      body.pose = nextPose;
      body.bones = body.rig.resolve!(nextPose);
    }
    const aligned = alignBearing(bodies[0], bodies[1], key);
    if (aligned.success) {
      for (const contact of planned) contacts.push(contact);
      return aligned;
    }
    const metric = aligned.errors[0]?.witness?.measured ?? Infinity;
    if (!bestFailure || metric < bestDepth) {
      bestFailure = aligned;
      bestDepth = metric;
    }
  }
  return bestFailure!;
}

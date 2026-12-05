import type { IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import type { AutoMovieEngineXpbdSnapshot } from "../../physics/AutoMovieEngineXpbdSnapshot";
import type { AutoMovieEngineXpbdSupportRows } from "../../physics/AutoMovieEngineXpbdSupportRows";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import type { IXpbdWorldBinding } from "../xpbd-world/IXpbdWorldBinding";

/** Capture the world state in snapshot order. */
export function writeXpbdWorldSnapshotState(
  world: IXpbdWorldBinding,
): AutoMovieEngineXpbdSnapshot.IState {
  let next: number = 0;
  for (const entries of [world.bodies, world.colliders, world.joints])
    for (const { handle } of entries) next = Math.max(next, handle + 1);
  return {
    format: 2,
    gravity: { ...world.gravity },
    settings: [
      world.timestep,
      world.allowedError,
      world.contactFrequency,
      next,
    ],
    bodies: world.bodies.map(
      (body: AutoMovieEngineXpbdBody): AutoMovieEngineXpbdSnapshot.IBodyState => ({
        handle: body.handle,
        dynamic: body.dynamic,
        values: [
          ...AutoMovieEngineVector3.toTuple(body.center),
          ...quaternion(body.orientation),
          ...AutoMovieEngineVector3.toTuple(body.previousCenter),
          ...quaternion(body.previousOrientation),
          ...AutoMovieEngineVector3.toTuple(body.velocity),
          ...AutoMovieEngineVector3.toTuple(body.angularVelocity),
          body.bodyMass,
          ...AutoMovieEngineVector3.toTuple(body.centerOfMass),
          ...AutoMovieEngineVector3.toTuple(body.inertia),
          ...quaternion(body.inertiaRotation),
          body.gravityScale,
          ...AutoMovieEngineVector3.toTuple(body.force),
          ...AutoMovieEngineVector3.toTuple(body.torque),
        ],
        next: body.next === undefined ? null : structuredClone(body.next),
      }),
    ),
    colliders: world.colliders.map(
      (
        collider: AutoMovieEngineXpbdCollider,
      ): AutoMovieEngineXpbdSnapshot.IColliderState => ({
        handle: collider.handle,
        body: collider.body.handle,
        shape: structuredClone(collider.shape),
        material: [collider.friction, collider.restitution, collider.sensor],
      }),
    ),
    joints: world.joints.map(
      (joint: AutoMovieEngineXpbdJoint): AutoMovieEngineXpbdSnapshot.IJointState => ({
        handle: joint.handle,
        bodies: [joint.parent.handle, joint.child.handle],
        joint: structuredClone(joint.joint),
        motors: Array.from(
          joint.motors,
          (motor): AutoMovieEngineXpbdJoint.IMotor | null =>
            motor === undefined ? null : { ...motor },
        ),
      }),
    ),
    contacts: world.lastContacts().map(
      (
        contact: AutoMovieEngineXpbdWorld.IContact,
      ): AutoMovieEngineXpbdSnapshot.IContactState => ({
        ...structuredClone({ ...contact, a: undefined, b: undefined }),
        a: contact.a.handle,
        b: contact.b.handle,
      }),
    ),
    activeSets: world.bodies.flatMap(
      (
        body: AutoMovieEngineXpbdBody,
      ): AutoMovieEngineXpbdSnapshot.IActiveSetState[] =>
        body.activeSet === undefined
          ? []
          : [
              {
                body: body.handle,
                first: body.activeSet.first.map(writeWarmPlace),
                second: body.activeSet.second.map(writeWarmPlace),
              },
            ],
    ),
  };
}

/** Encode a warm row with the snapshot's existing key grammar. */
function writeWarmPlace(
  [kind, owner, group, row]: AutoMovieEngineXpbdSupportRows.WarmPlace,
): string {
  if (kind === 0) return `n${owner}.${group}:${row}`;
  if (kind === 1)
    return `p${owner}.${group}:${row < 2 ? -1 : 1}${row % 2 === 0 ? -1 : 1}`;
  if (kind === 2) return `t${owner}.${group}:${row === 0 ? -1 : 1}`;
  if (kind === 3) return `c${owner}:${group}${row === 0 ? "-" : "+"}`;
  return `b${owner}`;
}

/** Read the components in snapshot order. */
function quaternion(q: IAutoMovieQuaternion): [number, number, number, number] {
  return [q.x, q.y, q.z, q.w];
}

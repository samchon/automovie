import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import type { AutoMovieEngineXpbdSnapshot } from "../../physics/AutoMovieEngineXpbdSnapshot";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { toTuple as toTupleVector3 } from "../vectors/vector3/toTuple";
import type { IXpbdWorldBinding } from "../xpbd-world/IXpbdWorldBinding";
import { quaternionXpbdWorldSnapshotState } from "./quaternionXpbdWorldSnapshotState";
import { writeWarmPlace } from "./writeWarmPlace";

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
          ...toTupleVector3(body.center),
          ...quaternionXpbdWorldSnapshotState(body.orientation),
          ...toTupleVector3(body.previousCenter),
          ...quaternionXpbdWorldSnapshotState(body.previousOrientation),
          ...toTupleVector3(body.velocity),
          ...toTupleVector3(body.angularVelocity),
          body.bodyMass,
          ...toTupleVector3(body.centerOfMass),
          ...toTupleVector3(body.inertia),
          ...quaternionXpbdWorldSnapshotState(body.inertiaRotation),
          body.gravityScale,
          ...toTupleVector3(body.force),
          ...toTupleVector3(body.torque),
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

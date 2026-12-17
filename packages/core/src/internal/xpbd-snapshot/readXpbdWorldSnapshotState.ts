import { AutoMovieCoreXpbdCollider } from "../../physics/collision/AutoMovieCoreXpbdCollider";
import { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { AutoMovieCoreXpbdJoint } from "../../physics/solver/AutoMovieCoreXpbdJoint";
import type { AutoMovieCoreXpbdSnapshot } from "../../physics/solver/AutoMovieCoreXpbdSnapshot";
import type { AutoMovieCoreXpbdWorld } from "../../physics/solver/AutoMovieCoreXpbdWorld";
import type { IXpbdWorldBinding } from "../xpbd-world/IXpbdWorldBinding";
import { legacyContactIndices } from "./legacyContactIndices";
import { readWarmLevel } from "./readWarmLevel";

/** Restore the recorded state into an empty world. */
export function readXpbdWorldSnapshotState(
  state: AutoMovieCoreXpbdSnapshot.IState,
  world: IXpbdWorldBinding,
): void {
  if (state.format !== undefined && state.format !== 2)
    throw new Error("Unsupported XPBD snapshot format");
  [world.timestep, world.allowedError, world.contactFrequency] =
    state.settings;
  const bodies: (AutoMovieCoreXpbdBody | undefined)[] = [];
  for (const entry of state.bodies) {
    const v: number[] = entry.values;
    const body: AutoMovieCoreXpbdBody = new AutoMovieCoreXpbdBody(
      entry.handle,
      entry.dynamic,
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 0, w: 1 },
    );
    body.center = { x: v[0]!, y: v[1]!, z: v[2]! };
    body.orientation = { x: v[3]!, y: v[4]!, z: v[5]!, w: v[6]! };
    body.previousCenter = { x: v[7]!, y: v[8]!, z: v[9]! };
    body.previousOrientation = { x: v[10]!, y: v[11]!, z: v[12]!, w: v[13]! };
    body.velocity = { x: v[14]!, y: v[15]!, z: v[16]! };
    body.angularVelocity = { x: v[17]!, y: v[18]!, z: v[19]! };
    body.bodyMass = v[20]!;
    body.centerOfMass = { x: v[21]!, y: v[22]!, z: v[23]! };
    body.inertia = { x: v[24]!, y: v[25]!, z: v[26]! };
    body.inertiaRotation = { x: v[27]!, y: v[28]!, z: v[29]!, w: v[30]! };
    body.gravityScale = v[31]!;
    body.force = { x: v[32]!, y: v[33]!, z: v[34]! };
    body.torque = { x: v[35]!, y: v[36]!, z: v[37]! };
    body.next = entry.next ?? undefined;
    world.bodies.push(body);
    bodies[entry.handle] = body;
  }
  for (const entry of state.colliders)
    world.colliders.push(
      new AutoMovieCoreXpbdCollider(
        entry.handle,
        bodies[entry.body]!,
        entry.shape,
        entry.material[0],
        entry.material[1],
        entry.material[2],
      ),
    );
  for (const entry of state.joints) {
    const joint: AutoMovieCoreXpbdJoint = new AutoMovieCoreXpbdJoint(
      entry.handle,
      bodies[entry.bodies[0]]!,
      bodies[entry.bodies[1]]!,
      entry.joint,
    );
    for (const [axis, motor] of entry.motors.entries())
      if (motor !== null) joint.motors[axis] = motor;
    world.adoptJoint(joint);
  }
  const colliders = new Map(
    world.colliders.map((collider) => [collider.handle, collider] as const),
  );
  const byIndex: boolean = legacyContactIndices(state, world, colliders);
  function collider(reference: number): AutoMovieCoreXpbdCollider {
    const found = byIndex
      ? world.colliders[reference]
      : colliders.get(reference);
    if (found === undefined) throw new Error("Unknown XPBD snapshot collider");
    return found;
  }
  world.adoptContacts(
    state.contacts.map(
      (
        entry: AutoMovieCoreXpbdSnapshot.IContactState,
      ): AutoMovieCoreXpbdWorld.IContact => ({
        ...entry,
        a: collider(entry.a),
        b: collider(entry.b),
      }),
    ),
  );
  for (const entry of state.activeSets)
    bodies[entry.body]!.activeSet = {
      first: readWarmLevel(entry.first),
      second: readWarmLevel(entry.second),
    };
  world.resume(state.settings[3]);
}

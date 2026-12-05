import { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import type { AutoMovieEngineXpbdSnapshot } from "../../physics/AutoMovieEngineXpbdSnapshot";
import type { AutoMovieEngineXpbdSupportRows } from "../../physics/AutoMovieEngineXpbdSupportRows";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import type { IXpbdWorldBinding } from "../xpbd-world/IXpbdWorldBinding";

/** Restore the recorded state into an empty world. */
export function readXpbdWorldSnapshotState(
  state: AutoMovieEngineXpbdSnapshot.IState,
  world: IXpbdWorldBinding,
): void {
  if (state.format !== undefined && state.format !== 2)
    throw new Error("Unsupported XPBD snapshot format");
  [world.timestep, world.allowedError, world.contactFrequency] =
    state.settings;
  const bodies: (AutoMovieEngineXpbdBody | undefined)[] = [];
  for (const entry of state.bodies) {
    const v: number[] = entry.values;
    const body: AutoMovieEngineXpbdBody = new AutoMovieEngineXpbdBody(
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
      new AutoMovieEngineXpbdCollider(
        entry.handle,
        bodies[entry.body]!,
        entry.shape,
        entry.material[0],
        entry.material[1],
        entry.material[2],
      ),
    );
  for (const entry of state.joints) {
    const joint: AutoMovieEngineXpbdJoint = new AutoMovieEngineXpbdJoint(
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
  function collider(reference: number): AutoMovieEngineXpbdCollider {
    const found = byIndex
      ? world.colliders[reference]
      : colliders.get(reference);
    if (found === undefined) throw new Error("Unknown XPBD snapshot collider");
    return found;
  }
  world.adoptContacts(
    state.contacts.map(
      (entry: AutoMovieEngineXpbdSnapshot.IContactState): AutoMovieEngineXpbdWorld.IContact => ({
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

/** Identify unambiguous pre-versioned collider references. */
function legacyContactIndices(
  state: AutoMovieEngineXpbdSnapshot.IState,
  world: IXpbdWorldBinding,
  colliders: ReadonlyMap<number, AutoMovieEngineXpbdCollider>,
): boolean {
  if (state.format !== undefined) return false;
  let indexed: boolean = true;
  let handled: boolean = true;
  let different: boolean = false;
  for (const { a, b } of state.contacts)
    for (const reference of [a, b]) {
      const index = world.colliders[reference];
      const handle = colliders.get(reference);
      indexed &&= index !== undefined;
      handled &&= handle !== undefined;
      different ||= index !== handle;
    }
  if (indexed && handled && different)
    throw new Error("Ambiguous legacy XPBD snapshot collider references");
  return indexed;
}

/** Read each snapshot key into the matching solver place once. */
function readWarmLevel(
  keys: readonly string[],
): AutoMovieEngineXpbdSupportRows.WarmPlace[] {
  const active: AutoMovieEngineXpbdSupportRows.WarmPlace[] = [];
  for (const key of keys) {
    const patch = /^([npt])(\d+)\.(\d+):(-?\d+(?:-\d+)?)$/.exec(key);
    if (patch !== null) {
      const [kind, owner, group, row] = patch.slice(1);
      if (kind === "n") active.push([0, Number(owner), Number(group), Number(row)]);
      else if (kind === "p") {
        const place = ["-1-1", "-11", "1-1", "11"].indexOf(row!);
        if (place >= 0) active.push([1, Number(owner), Number(group), place]);
      } else if (row === "-1" || row === "1")
        active.push([2, Number(owner), Number(group), row === "-1" ? 0 : 1]);
      continue;
    }
    const cap = /^c(\d+):(\d+)([-+])$/.exec(key);
    if (cap !== null) active.push([3, Number(cap[1]), Number(cap[2]), cap[3] === "-" ? 0 : 1]);
    const bound = /^b(\d+)$/.exec(key);
    if (bound !== null) active.push([4, Number(bound[1]), 0, 0]);
  }
  return active;
}

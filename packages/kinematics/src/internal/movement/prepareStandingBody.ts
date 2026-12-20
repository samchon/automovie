import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as R,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionMoved,
  IAutoMovieMotionMovementLeggedPose,
  IAutoMovieMotionPose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRoute } from "./IRoute";
import { prepareEntityRig } from "./prepareEntityRig";
import { prepareLeggedPivot } from "./prepareLeggedPivot";
import { prepareLeggedTrack } from "./prepareLeggedTrack";
import { prepareStandingLeg } from "./prepareStandingLeg";
import { routeIndex } from "./routeIndex";
import { sampleRoute } from "./sampleRoute";

export function prepareStandingBody(
  entity: IAutoMovieEntity,
  source: Pick<IAutoMovieMotionMovementLeggedPose, "keys" | "shakes" | "table">,
  height: number,
  route?: IRoute,
): IAutoMovieMotionMoved.IBody | null {
  const { keys, shakes = [], table } = source;
  const rig = prepareEntityRig(entity, new Set());
  if (!rig || !table.limbs.length) return null;
  const zero = { x: 0, y: 0, z: 0 };
  const rest = rig.prepared.pose({ root: { position: zero, rotation: Q.identity() }, links: {}, travels: {} });
  const bones = new Map(entity.rig.bones.map((row) => [row.bone, row]));
  const trunk = entity.rig.bones.find((row) => row.parent === null);
  if (!trunk) return null;
  const support = prepareLeggedPivot(entity, rest, source, rest.links[trunk.bone]!.position);
  if (!support) return null;
  const { pivot, flying, angle } = support;
  const feet = new Set(table.limbs.map((limb) => limb.effector));
  if (feet.size !== table.limbs.length) return null;
  const written = new Set<string>();
  const ancestors = new Set<string>();
  const targets = keys.map((key) => {
    const places = new Map<string, IAutoMovieVector3>();
    if (!["stand", "sit", "rear", "buck"].includes(key.posture) ||
        (key.posture === "rear" && !(key.pitch !== undefined && key.pitch > 0 && key.pitch <= 90)) ||
        (key.posture === "buck" && !(key.pitch !== undefined && key.pitch < 0 && key.pitch >= -90)) ||
        (key.posture === "sit" && (key.pitch !== undefined || key.shift)) ||
        key.heading || key.planted?.length === 0 ||
        key.planted?.some((id) => !feet.has(id)))
      throw new RangeError("The standing solver requires named foot supports and a fixed heading.");
    for (const { effector, point, frame } of key.reaches ?? []) {
      if (!feet.has(effector) || places.has(effector) || !("x" in point) || (route && frame === "world"))
        throw new RangeError("The target requires a foot and a resolved support frame.");
      const sole = rest.effectors[effector]!.position;
      const offset = frame === "rest" ? point : V.subtract(point, { ...sole, y: height });
      if (!(offset.y >= 0) || (offset.y > 0 && key.planted?.includes(effector)))
        throw new RangeError("A foot needs a unique standing target on or above the plane.");
      places.set(effector, offset);
    }
    for (const [id, weight] of Object.entries(key.bears ?? {}))
      if (weight !== 0 || !places.has(id))
        throw new RangeError("Only an unloaded reaching foot can override standing support.");
    const planted = key.planted;
    if (planted && [...feet].some((id) => !planted.includes(id) && !places.has(id)))
      throw new RangeError("A lifted foot needs a target.");
    return places;
  });
  type Track = ReturnType<typeof prepareLeggedTrack>;
  interface ILeg {
    apply: NonNullable<ReturnType<typeof prepareStandingLeg>>;
    read: Track;
    released: boolean;
  }
  const legs: ILeg[] = [];
  for (const id of feet) {
    const foot = entity.effectors.find((row) => row.id === id);
    if (!foot) return null;
    for (const link of foot.chain) {
      if (written.has(link)) return null;
      written.add(link);
      const joint = bones.get(link)?.joint;
      if (joint?.type !== "spherical" || joint.locked?.includes("flexion")) return null;
    }
    for (let bone = bones.get(foot.link); bone; bone = bone.parent === null ? undefined : bones.get(bone.parent))
      ancestors.add(bone.bone);
    const apply = prepareStandingLeg(rest, foot);
    if (!apply) return null;
    const read = prepareLeggedTrack(keys, targets.map((places) => places.get(id) ?? zero));
    legs.push({ apply, read, released: flying.has(id) && !targets.some((places) => places.has(id)) });
  }
  // Express trunk displacement about the translated footprint. A common
  // landing offset moves the whole stand and leaves every leg at rest.
  const shift = prepareLeggedTrack(keys, keys.map((key, i) => {
    let value = key.shift ?? zero;
    for (const [id, point] of targets[i]!)
      if (!flying.has(id)) value = V.addScaled(value, { ...point, y: 0 }, 1 / feet.size);
    return value;
  }));
  const pitch = prepareLeggedTrack(keys, keys.map((key) => ({
    ...zero, x: key.posture === "sit" ? -angle : -(key.pitch ?? 0),
  })));
  const rotate = Q.prepareAxisAngle({ ...zero, x: 1 });
  const euler = Q.prepareFromEuler();
  const aim = R.prepareShortestArcFrom({ ...zero, y: 1 });
  const drivers = new Set(keys.flatMap((key) => [...Object.keys(key.turns ?? {}), ...Object.keys(key.directions ?? {})]));
  for (const shake of shakes) {
    if (!(shake.start >= keys[0]!.time && shake.end <= keys.at(-1)!.time && shake.end > shake.start &&
        shake.rate > 0 && Number.isFinite(2 * Math.PI * shake.rate * (shake.end - shake.start)) &&
        Number.isFinite(shake.amplitude))) return null;
    for (const id of shake.links) drivers.add(id);
  }
  type Turn = (u: number) => IAutoMovieQuaternion;
  interface ILink {
    id: string;
    track?: Track;
    rotations: IAutoMovieQuaternion[];
    blends: Turn[];
    waves: Array<(typeof shakes)[number] & { turn: Turn }>;
  }
  const turns: ILink[] = [];
  for (const id of drivers) {
    const bone = bones.get(id);
    if (ancestors.has(id) || bone?.joint.type !== "spherical") return null;
    const direct: boolean = keys.some((key) => key.directions?.[id] !== undefined);
    if (direct && keys.some((key) => key.turns?.[id])) return null;
    const track = direct ? undefined : prepareLeggedTrack(keys, keys.map((key) => {
      const [x, y, z] = key.turns?.[id] ?? [0, 0, 0];
      return { x, y, z };
    }));
    const rotations = direct ? keys.map((key) => {
      const direction = key.directions?.[id];
      if (!direction) return Q.identity();
      if (!(V.length(direction) > 0 && Number.isFinite(V.length(direction)))) throw new RangeError("Invalid link direction.");
      return aim(Q.rotateVector(Q.inverse(bone.rest.rotation), V.normalize(direction)));
    }) : [];
    const blends = rotations.slice(1).map((b, i) => Q.prepareSlerp(rotations[i]!, b));
    const waves = shakes.filter((shake) => shake.links.includes(id)).map((shake) => ({
      ...shake, turn: Q.prepareAxisAngle({ ...zero, [shake.axis ?? "z"]: 1 }),
    }));
    turns.push({ id, track, rotations, blends, waves });
  }
  const start: number = keys[0]!.time;
  const end: number = keys.at(-1)!.time;
  function state(time: number) {
    const t: number = Math.max(start, Math.min(end, time));
    const i: number = routeIndex(keys, t, (key) => key.time);
    const a = keys[i]!;
    const b = keys[i + 1];
    const u: number = b ? (t - a.time) / (b.time - a.time) : 0;
    const rotation = rotate(pitch(i, u).x);
    const translation = shift(i, u);
    const position = V.add(translation, V.subtract(pivot, Q.rotateVector(rotation, pivot)));
    const body: Frame = { position, rotation };
    const base: Frame = route ? sampleRoute(route, t).frame : { position: { ...zero }, rotation: Q.identity() };
    base.position.y += height;
    return { t, i, u, body, translation, root: Rigid.prepareCompose(base)(body) };
  }
  function pose(time: number): IAutoMovieMotionPose {
    const { t, i, u, body, translation, root } = state(time);
    const links: Record<string, IAutoMovieQuaternion> = Object.create(null);
    // A released pair follows the pitched trunk. Its bend still responds to
    // the gather, so takeoff starts at the same planted contacts.
    const gathered = { position: translation, rotation: Q.identity() };
    for (const leg of legs) leg.apply(leg.released ? gathered : body, leg.read(i, u), links);
    for (const { id, rotations, blends, track, waves } of turns) {
      const blend = blends[i];
      let turn = track ? euler({ ...track(i, u), order: "XYZ" }) : blend ? blend(u) : Q.copy(rotations[i]!);
      for (const wave of waves) if (t > wave.start && t < wave.end)
        turn = Q.multiply(turn, wave.turn(wave.amplitude * Math.sin(2 * Math.PI * wave.rate * (t - wave.start))));
      links[id] = turn;
    }
    return { root, links: { ...links }, travels: {} };
  }
  for (const key of keys) if (!rig.admits(pose(key.time))) return null;
  return {
    start, end, entity: structuredClone(entity), cycles: [], instants: [], pose,
    root: (t) => state(t).root, rate: () => null,
    frame: (type, id, time) => rig.frame(pose(time), type, id),
  };
}

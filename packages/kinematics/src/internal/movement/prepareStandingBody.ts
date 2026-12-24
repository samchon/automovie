import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as R,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieEntity,
  IAutoMovieMotionMoved,
  IAutoMovieMotionMovementLeggedPose,
  IAutoMovieMotionPose,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRoute } from "./IRoute";
import { prepareEntityRig } from "./prepareEntityRig";
import { prepareLeggedAir } from "./prepareLeggedAir";
import { prepareLeggedAttention } from "./prepareLeggedAttention";
import { prepareLeggedFold } from "./prepareLeggedFold";
import { prepareLeggedPivot } from "./prepareLeggedPivot";
import { prepareLeggedShakes } from "./prepareLeggedShakes";
import { prepareLeggedSkin } from "./prepareLeggedSkin";
import { prepareLeggedTarget } from "./prepareLeggedTarget";
import { prepareLeggedTrack } from "./prepareLeggedTrack";
import { prepareLeggedTurn } from "./prepareLeggedTurn";
import { prepareStandingLeg } from "./prepareStandingLeg";
import { routeIndex } from "./routeIndex";
import { sampleRoute } from "./sampleRoute";

export function prepareStandingBody(
  entity: IAutoMovieEntity,
  source: Pick<IAutoMovieMotionMovementLeggedPose, "keys" | "shakes" | "table" | "attention" | "breath" | "twitches">,
  height: number,
  route?: IRoute,
  withers?: number,
  performance?: Parameters<typeof prepareLeggedTarget>[1],
): IAutoMovieMotionMoved.IBody | null {
  const { keys, shakes = [], table } = source;
  const rig = prepareEntityRig(entity, new Set());
  if (!rig || !table.limbs.length) return null;
  const zero = { x: 0, y: 0, z: 0 };
  const rest = rig.prepared.pose({
    root: { position: zero, rotation: Q.identity() },
    links: {},
    travels: {},
  });
  const bones = new Map(entity.rig.bones.map((row) => [row.bone, row]));
  const trunk = entity.rig.bones.find((row) => row.parent === null);
  if (!trunk) return null;
  const support = prepareLeggedPivot(
    entity,
    rest,
    source,
    rest.links[trunk.bone]!.position,
  );
  if (!support) return null;
  const { pivot, flying, angle } = support;
  const fold = prepareLeggedFold(rig.prepared, rest, source);
  const feet = new Set(table.limbs.map((limb) => limb.effector));
  const effectors = new Map(entity.effectors.map((foot) => [foot.id, foot]));
  if (
    feet.size !== table.limbs.length ||
    [...feet].some((id) => !effectors.has(id))
  )
    return null;
  const turning = prepareLeggedTurn(source, rest, withers);
  if (turning === null) return null;
  const airborne: boolean = keys.some((key) => key.planted?.length === 0);
  if (airborne && (route ||
    source.attention?.length ||
    shakes.length))
    return null;
  const mouths = new Set<string>();
  const folded = new Set<string>();
  const articulated = new Set<string>();
  const written = new Set<string>();
  const ancestors = new Set<string>();
  type LiveTargetKey =
    | { readonly kind: "point"; readonly x: number; readonly y: number; readonly z: number }
    | { readonly kind: "site"; readonly entity: string | undefined; readonly site: string; readonly along: number };
  function sameLiveTarget(a: LiveTargetKey, b: LiveTargetKey): boolean {
    if (a.kind !== b.kind) return false;
    return a.kind === "point" && b.kind === "point"
      ? a.x === b.x && a.y === b.y && a.z === b.z
      : a.kind === "site" && b.kind === "site"
        ? a.entity === b.entity && a.site === b.site && a.along === b.along
        : false;
  }
  const live = keys.map(
    () => new Map<string, { targetKey: LiveTargetKey; at: (
      time: number,
    ) => IAutoMovieVector3 }>(),
  );
  const targets = keys.map((key, index) => {
    const places = new Map<string, IAutoMovieVector3>();
    if ((!fold && !["stand", "sit", "rear", "buck"].includes(key.posture)) ||
        (key.posture === "rear" && !(key.pitch !== undefined && key.pitch > 0 && key.pitch <= 90)) ||
        (key.posture === "buck" && !(key.pitch !== undefined && key.pitch < 0 && key.pitch >= -90)) ||
        (key.posture === "sit" && (key.pitch !== undefined || key.shift)) ||
        (key.planted && new Set(key.planted).size !== key.planted.length) ||
        key.planted?.some((id) => !feet.has(id)))
      throw new RangeError("The standing solver requires named foot supports and a fixed heading.");
    for (const { effector, point, frame } of key.reaches ?? []) {
      const mouth: boolean = effectors.get(effector)?.kind === "mouth";
      if ((!mouth && !feet.has(effector)) || places.has(effector))
        throw new RangeError("The target requires a foot and a resolved support frame.");
      const sole = rest.effectors[effector]!.position;
      if (mouth) mouths.add(effector);
      let offset: IAutoMovieVector3;
      if ("x" in point && frame === "rest")
        offset = { ...point, y: point.y + (mouth ? sole.y : 0) };
      else {
        const target = "x" in point ? () => point : prepareLeggedTarget(point, performance);
        const at = (t: number): IAutoMovieVector3 => {
          const world = target(t);
          const delta = V.subtract("position" in world ? world.position : world, { ...zero, y: height });
          const base = route && sampleRoute(route, t).frame;
          const local = base ? Q.rotateVector(Q.inverse(base.rotation), V.subtract(delta, base.position)) : delta;
          return V.subtract(local, { ...sole, y: 0 });
        };
        offset = at(key.time);
        const targetKey: LiveTargetKey = "x" in point
          ? { kind: "point", x: point.x, y: point.y, z: point.z }
          : { kind: "site", entity: point.entity, site: point.site, along: point.along ?? 0 };
        live[index]!.set(effector, { targetKey, at });
      }
      if (!(offset.y >= 0) || (offset.y > 0 && key.planted?.includes(effector)))
        throw new RangeError("A foot needs a unique standing target on or above the plane.");
      places.set(effector, offset);
    }
    const planted = key.planted;
    if (planted?.length) for (const id of feet) {
      if (planted.includes(id) || places.has(id)) continue;
      const chain = effectors.get(id)!.chain;
      if (!chain.some((link) => key.turns?.[link]))
        throw new RangeError("A lifted foot needs a target or a fold.");
      folded.add(id);
      for (const link of chain) articulated.add(link);
    }
    for (const [id, weight] of Object.entries(key.bears ?? {}))
      if (
        weight !== 0 || !feet.has(id) || (!places.has(id) && (!planted || planted.includes(id)))
      )
        throw new RangeError("Only an unloaded reaching foot can override standing support.");
    return places;
  });
  type Track = ReturnType<typeof prepareLeggedTrack>;
  interface ILeg {
    apply: NonNullable<ReturnType<typeof prepareStandingLeg>>;
    read: (i: number, u: number, t: number) => IAutoMovieVector3;
    released: boolean;
  }
  const legs: ILeg[] = [];
  for (const id of [...feet, ...mouths]) {
    const foot = effectors.get(id);
    if (!foot) return null;
    for (const link of foot.chain) {
      if (written.has(link)) return null;
      written.add(link);
      const joint = bones.get(link)?.joint;
      if (joint?.type !== "spherical" || joint.locked?.includes("flexion"))
        return null;
    }
    for (
      let bone = bones.get(foot.link);
      bone;
      bone = bone.parent === null ? undefined : bones.get(bone.parent)
    )
      ancestors.add(bone.bone);
    if (folded.has(id)) {
      if (keys.some((key) => key.posture !== "stand" || key.pitch || key.shift || key.reaches?.length ||
          (foot.chain.some((link) => key.turns?.[link]) && (!key.planted || key.planted.includes(id))))) return null;
      continue;
    }
    if (fold?.released.has(id)) continue;
    const apply = prepareStandingLeg(rest, foot, entity);
    if (!apply) return null;
    const home = mouths.has(id)
      ? { ...zero, y: rest.effectors[id]!.position.y }
      : zero;
    const step = turning?.foot(id);
    const curve = prepareLeggedTrack(
      keys,
      targets.map((places) => places.get(id) ?? home),
    );
    const read = (i: number, u: number, t: number): IAutoMovieVector3 => {
      if (step) return step(t);
      const target = live[i]!.get(id);
      const next = live[i + 1]?.get(id);
      return target && next && sameLiveTarget(target.targetKey, next.targetKey)
        ? target.at(t)
        : curve(i, u);
    };
    legs.push({ apply, read, released: flying.has(id) &&
      !targets.some((places, i) => keys[i]!.posture !== "stand" && places.has(id)) });
  }
  // Express trunk displacement about the translated footprint. A common
  // landing offset moves the whole stand and leaves every leg at rest.
  const shift = prepareLeggedTrack(keys, keys.map((key, i) => {
    let value = key.shift ?? zero;
    for (const [id, point] of targets[i]!)
      if (!fold && feet.has(id) && !flying.has(id))
        value = V.addScaled(value, { ...point, y: 0 }, 1 / (feet.size - flying.size));
    return value;
  }));
  const pitch = prepareLeggedTrack(
    keys,
    keys.map((key) => ({
      ...zero,
      x: key.posture === "sit" ? -angle : -(key.pitch ?? 0),
    })),
  );
  const rotate = Q.prepareAxisAngle({ ...zero, x: 1 });
  const euler = Q.prepareFromEuler();
  const aim = R.prepareShortestArcFrom({ ...zero, y: 1 });
  const drivers = new Set(
    keys.flatMap((key) =>
      key.planted?.length === 0
        ? []
        : [
            ...Object.keys(key.turns ?? {}),
            ...Object.keys(key.directions ?? {}),
          ],
    ),
  );
  for (const shake of shakes) {
    if (!(shake.start >= keys[0]!.time && shake.end <= keys.at(-1)!.time && shake.end > shake.start &&
        shake.rate > 0 && Number.isFinite(2 * Math.PI * shake.rate * (shake.end - shake.start)) &&
        Number.isFinite(shake.amplitude) && shake.links.length && new Set(shake.links).size === shake.links.length)) return null;
    for (const id of shake.links) if (id !== trunk.bone) drivers.add(id);
  }
  const roll = prepareLeggedShakes(shakes, trunk.bone, { ...zero, z: 1 });
  if (
    roll &&
    (turning ||
    folded.size ||
    keys.some((key) => key.posture !== "stand"))
  )
    return null;
  type Turn = (u: number) => IAutoMovieQuaternion;
  interface ILink {
    id: string;
    track?: Track;
    rotations: IAutoMovieQuaternion[];
    blends: Turn[];
    waves: ReturnType<typeof prepareLeggedShakes>;
  }
  const turns: ILink[] = [];
  for (const id of drivers) {
    const bone = bones.get(id);
    if (
      (ancestors.has(id) &&
      !articulated.has(id)) ||
      bone?.joint.type !== "spherical"
    )
      return null;
    const direct: boolean = keys.some(
      (key) => key.directions?.[id] !== undefined,
    );
    if (direct && keys.some((key) => key.turns?.[id])) return null;
    const track = direct
      ? undefined
      : prepareLeggedTrack(
          keys,
          keys.map((key) => {
            const [x, y, z] = key.turns?.[id] ?? [0, 0, 0];
            return { x, y, z };
          }),
        );
    const rotations = direct ? keys.map((key) => {
      const direction = key.directions?.[id];
      if (!direction) return Q.identity();
      if (!(V.length(direction) > 0 && Number.isFinite(V.length(direction))))
        throw new RangeError("Invalid link direction.");
      return aim(Q.rotateVector(Q.inverse(bone.rest.rotation), V.normalize(direction)));
    }) : [];
    const blends = rotations.slice(1).map((b, i) =>
      Q.prepareSlerp(rotations[i]!, b),
    );
    const waves = prepareLeggedShakes(shakes, id, bone.joint.axes.twist);
    if (waves && (ancestors.has(id) || bone.joint.locked?.length)) return null;
    // Every shake vanishes at both key boundaries. A key-only check
    // therefore misses a forbidden twist until the first interior read.
    if (waves && bone.joint.limit.type === "clinical" && !bone.joint.limit.constraint.twist &&
        shakes.some((shake) => shake.amplitude !== 0 && !shake.axis && shake.links.includes(id))) return null;
    turns.push({ id, track, rotations, blends, waves });
  }
  const start: number = keys[0]!.time;
  const end: number = keys.at(-1)!.time;
  const attention = prepareLeggedAttention(
    rig.prepared,
    source.attention ?? [],
    start,
    end,
    ancestors,
    performance,
  );
  function state(time: number) {
    const t: number = Math.max(start, Math.min(end, time));
    const i: number = routeIndex(keys, t, (key) => key.time);
    const a = keys[i]!;
    const b = keys[i + 1];
    const u: number = b ? (t - a.time) / (b.time - a.time) : 0;
    const tilt = rotate(pitch(i, u).x);
    const rotation = roll ? roll(t, tilt) : tilt;
    const translation = shift(i, u);
    const position = V.add(
      translation,
      V.subtract(pivot, Q.rotateVector(rotation, pivot)),
    );
    const folded = fold?.at(i, u);
    const body: Frame = folded?.root ??
      (turning ? turning.root(t) : { position, rotation });
    const base: Frame = route
      ? sampleRoute(route, t).frame
      : { position: { ...zero }, rotation: Q.identity() };
    base.position.y += height;
    return {
      t,
      i,
      u,
      body,
      translation,
      root: Rigid.prepareCompose(base)(body),
      bends: folded?.links,
    };
  }
  function planted(time: number): IAutoMovieMotionPose {
    const { t, i, u, body, translation, root, bends } = state(time);
    const links: Record<string, IAutoMovieQuaternion> = bends ??
      Object.create(null);
    // A released pair follows the pitched trunk. Its bend still responds to
    // the gather, so takeoff starts at the same planted contacts.
    const gathered = {
      position: { ...zero, y: translation.y },
      rotation: Q.identity(),
    };
    for (const leg of legs)
      leg.apply(leg.released ? gathered : body, leg.released ? zero : leg.read(i, u, t), links);
    for (const { id, rotations, blends, track, waves } of turns) {
      const blend = blends[i];
      const turn = track
        ? euler({ ...track(i, u), order: "XYZ" })
        : blend
          ? blend(u)
          : Q.copy(rotations[i]!);
      links[id] = waves ? waves(t, turn) : turn;
    }
    for (const window of attention) window.apply(t, root, links);
    return { root, links: { ...links }, travels: {} };
  }
  const flights = prepareLeggedAir(keys, planted, bones);
  if (!flights) return null;
  const flight = (time: number) => airborne && time >= start && time < end
    ? flights.get(routeIndex(keys, time, (key) => key.time))
    : undefined;
  function pose(time: number): IAutoMovieMotionPose {
    return flight(time)?.pose(time) ?? planted(time);
  }
  const validate = rig.prepared.links!(
    entity.effectors.flatMap((effector) => effector.chain),
  );
  for (let i = 0; i < keys.length; ++i) {
    validate(pose(keys[i]!.time));
    if (i + 1 < keys.length) {
      const a = keys[i]!.time;
      const b = keys[i + 1]!.time;
      for (const frac of [0.25, 0.5, 0.75]) validate(pose(a + (b - a) * frac));
    }
  }
  for (const window of attention) validate(pose(window.peak));
  const root = (t: number) => flight(t)?.root(t) ?? state(t).root;
  const skin = prepareLeggedSkin(source, start, end, root, performance);
  return {
    start,
    end,
    entity,
    cycles: [],
    pose,
    skin,
    instants: keys.map((key, i) => ({
      name: key.posture + (i + 1),
      time: key.time,
    })),
    root,
    rate: () => null,
    frame: (type, id, time) => rig.frame(pose(time), type, id),
  };
}

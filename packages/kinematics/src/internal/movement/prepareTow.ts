import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as R,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionMoved as Moved,
  IAutoMovieMotionPose as Pose,
  IAutoMovieVehicle as Vehicle,
} from "@automovie/interface";

import { prepareEntityRig } from "./prepareEntityRig";
import { routeIndex } from "./routeIndex";

/** A rigid shaft pitches about a rolling axle and stays on the displayed site. */
export function prepareTow(
  leader: Moved.IBody, site: string, floor: number, cart: Moved.IBody,
  entity: IAutoMovieEntity, gear: Vehicle.ITowed,
) {
  const { start, end } = cart;
  const { axle, coupling, wheels } = gear;
  const rig = prepareEntityRig(entity, new Set());
  if (!rig || gear.front || !wheels.length || !(axle.y > 0 &&
    coupling.z > axle.z) ||
      axle.x !== coupling.x || !Number.isFinite(floor) ||
      !(leader.start <= start &&
        start < end &&
        end <= leader.end &&
        Number.isFinite(end)))
    throw new RangeError("A level tow needs one axle, a forward coupling and a finite leader interval.");
  if (
    wheels.some(({ spin }) => !entity.rig.bones.some((row) => row.bone === spin))
  )
    throw new RangeError("A rolling wheel is missing from the rig.");
  const rest = rig.prepared.links!(wheels.map((wheel) => wheel.spin))({
    root: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() },
    links: {},
    travels: {},
  });
  const names = new Set<string>();
  const drives = cart.pose(start).travels;
  const stations = wheels.map(({ spin, radius }) => {
    const joint = entity.rig.bones.find((bone) => bone.bone === spin)?.joint;
    const point = rest[spin]?.position;
    if (joint?.type !== "continuous" || joint.coupling || names.has(spin) || Object.hasOwn(drives, spin) ||
        !point || point.z !== axle.z || point.y !== axle.y || radius !== axle.y)
      throw new RangeError("The rolling axle needs independent continuous wheels at their measured radii.");
    names.add(spin);
    return { spin, radius, x: point.x - axle.x };
  });
  const arm = V.subtract(coupling, axle);
  const length = Math.hypot(arm.y, arm.z);
  const neutral = Math.atan2(arm.y, arm.z);
  function hitch(time: number) {
    const point = leader.frame("site", site, time)?.position;
    if (!point) throw new RangeError("The leader has no such hitch site.");
    const dy = point.y - floor - axle.y;
    const reach = Math.sqrt((length - dy) * (length + dy));
    if (!(reach > 0 &&
      Number.isFinite(reach)))
      throw new RangeError("The hitch is outside the shaft's reach.");
    return { time, point, reach, pitch: neutral - Math.atan2(dy, reach) };
  }
  const forward = Q.rotateVector(
    (leader.root?.(start) ?? leader.pose(start).root).rotation,
    { x: 0, y: 0, z: 1 },
  );
  const initial = {
    ...hitch(start),
    yaw: Math.atan2(forward.x, forward.z),
    distance: 0,
  };
  // The axle chord has no component perpendicular to its mean heading.
  // Project both shaft ends onto that normal and solve for tan(turn / 2).
  // Integrate the signed axle arc once at each leader event, so seeking
  // needs only the residual chord from the preceding event.
  function advance(a: typeof initial, time: number) {
    const b = hitch(time);
    const delta = V.subtract(b.point, a.point);
    const sin = Math.sin(a.yaw);
    const cos = Math.cos(a.yaw);
    const along = delta.x * sin + delta.z * cos;
    const across = delta.x * cos - delta.z * sin;
    const half = Math.atan2(across, a.reach + b.reach + along);
    if (!(Math.abs(half) <
      Math.PI / 2))
      throw new RangeError("The hitch reverses past the rolling axle.");
    const chord = (along + a.reach -
      b.reach) * Math.cos(half) +
      across * Math.sin(half);
    const distance = a.distance +
      (half ? chord * half / Math.sin(half) : chord);
    return { ...b, yaw: a.yaw + 2 * half, distance };
  }
  const knots = [initial];
  for (const { time } of leader.instants)
    if (time > knots.at(-1)!.time && time < end)
      knots.push(advance(knots.at(-1)!, time));
  knots.push(advance(knots.at(-1)!, end));
  let previous = initial;
  function sample(t: number) {
    const time = Math.max(start, Math.min(end, t));
    if (previous.time !== time) {
      const a = knots[routeIndex(knots, time, (row) => row.time)]!;
      previous = a.time === time ? a : advance(a, time);
    }
    return previous;
  }
  function root(t: number) {
    const { point, yaw, pitch } = sample(t);
    const rotation = Q.multiply(
      R.axisAngle({ x: 0, y: 1, z: 0 }, yaw * R.RAD2DEG),
      R.axisAngle({ x: 1, y: 0, z: 0 }, pitch * R.RAD2DEG),
    );
    return {
      position: V.subtract(point, Q.rotateVector(rotation, coupling)),
      rotation,
    };
  }
  function pose(t: number): Pose {
    const { distance, yaw, pitch } = sample(t);
    const { links, travels: extra } = cart.pose(t);
    const travels = { ...extra };
    for (const { spin, radius, x } of stations)
      travels[spin] =
        ((distance -
        x * (yaw -
        initial.yaw)) / radius -
        (pitch -
        initial.pitch)) * R.RAD2DEG;
    return { root: root(t), links, travels };
  }
  return {
    ...cart,
    entity,
    pose,
    root,
    rate: () => null,
    frame: (type, id, time) => rig.frame(pose(time), type, id),
  } satisfies Moved.IBody;
}

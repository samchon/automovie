import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionMovementDrawn as Drawn,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieEntity,
  IAutoMovieMotionPose,
  IAutoMovieMotionMoved as Moved,
  IAutoMovieQuaternion as Quaternion,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { prepareEntityRig } from "./prepareEntityRig";
import { routeIndex } from "./routeIndex";

/** A taut line on a plane. The load's +Z follows the leader's horizontal heading. */
export function prepareDrawn(
  movement: Context.IData<Drawn>,
  leader: Moved.IBody,
  entity: IAutoMovieEntity,
): Moved.IBody {
  const { start, end } = leader;
  const { length, site, leader: source } = movement;
  let owner = source;
  while (owner.type === "drawn" && !owner.ground) owner = owner.leader;
  const ground = movement.ground ?? (owner.type === "vehicle" ? owner.guide.surface :
    "ground" in owner ? owner.ground : undefined);
  if (ground?.type !== "plane" || !Number.isFinite(ground.height))
    throw new RangeError("Supply a level support.");
  const floor: number = ground.height;
  if (!(length > 0 &&
    Number.isFinite(length)))
    throw new RangeError("The draught needs a positive finite length.");
  const rig = prepareEntityRig(entity, new Set());
  const neutral: IAutoMovieMotionPose = {
    root: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() },
    links: {},
    travels: {},
  };
  if (!rig?.admits(neutral))
    throw new RangeError("The load has no valid rest pose.");
  const sites = rig.prepared.pose(neutral).sites;
  function local(id: string): Vector {
    if (!Object.hasOwn(sites, id))
      throw new RangeError("Missing load site " + id + ".");
    return sites[id]!.position;
  }
  const coupling: Vector = local(movement.coupling);
  const rests: Vector[] = movement.rests.map(local);
  const first = rests[0];
  if (!first) throw new RangeError("Name at least one resting site.");
  const front: Vector = { x: 0, y: 0, z: 1 };
  const up: Vector = { x: 0, y: 1, z: 0 };
  // Roll about +Z until the projected chord through the supports is horizontal.
  const other = rests.find((point) => point.y !== first.y);
  let roll: Quaternion = Q.identity();
  if (other) {
    const dx: number = other.x - first.x;
    const dy: number = other.y - first.y;
    const angle: number = Math.atan2(-dy * (dx < 0 ? -1 : 1), Math.abs(dx));
    roll = { x: 0, y: 0, z: Math.sin(angle / 2), w: Math.cos(angle / 2) };
  }
  const restY: number = Q.rotateVector(roll, first).y;
  for (const point of rests) {
    // Two rotated coordinates each use two quaternion cross products.
    const bound: number = 16 *
      Number.EPSILON *
      Math.max(Math.hypot(point.x, point.y), Math.hypot(first.x, first.y));
    if (!(Math.abs(Q.rotateVector(roll, point).y - restY) <= bound))
      throw new RangeError("The resting sites cannot share a horizontal support by rolling.");
  }
  function leaderRoot(time: number): Frame {
    return leader.root?.(time) ?? leader.pose(time).root;
  }
  const works = (movement.works ?? []).map((work, i) => {
    const previous: number = movement.works?.[i - 1]?.end ?? start;
    if (!(previous <= work.start && work.start < work.end && work.end <= end && work.depth > 0 &&
      work.entry > 0 && [work.start, work.end, work.depth, work.entry].every(Number.isFinite)))
      throw new RangeError("Work stretches need ordered intervals, positive depth and entry distance.");
    return { ...work, y: local(work.site).y, from: leaderRoot(work.start).position };
  });
  function root(time: number): Frame {
    const t: number = Math.max(start, Math.min(end, time));
    const hitch = leader.frame("site", site, t);
    if (!hitch) throw new RangeError("Missing leader site " + site + ".");
    const carrier: Frame = leaderRoot(t);
    const axis: Vector = V.horizontal(Q.rotateVector(carrier.rotation, front));
    if (!(V.length(axis) >
      0))
      throw new RangeError("The leader needs a horizontal heading.");
    const forward: Vector = V.normalize(axis);
    const yaw: Quaternion = Rotation.aimPlane(front, up, forward, up, 0);
    const work = works[routeIndex(works, t, (row) => row.start)];
    const cutting = work && work.start <= t && t < work.end;
    const rotation = cutting ? yaw : Q.multiply(yaw, roll);
    const y: number = cutting
      ? floor - work.y - work.depth * Math.min(1, V.horizontalDistance(carrier.position, work.from) / work.entry)
      : floor - restY;
    const hook: Vector = Q.rotateVector(rotation, coupling);
    // Pythagoras in metres, factored to avoid squaring the line length.
    const rise: number = Math.abs(hitch.position.y - (y + hook.y));
    if (!(rise <=
      length))
      throw new RangeError("The draught cannot span the height difference.");
    const run: number = length *
      Math.sqrt((length - rise) / length * (1 + rise / length));
    const position = V.addScaled(
      V.subtract(hitch.position, hook),
      forward,
      -run,
    );
    if (![position.x, y, position.z].every(Number.isFinite))
      throw new RangeError("The load exceeds coordinate range.");
    return { position: { ...position, y }, rotation };
  }
  function pose(t: number): IAutoMovieMotionPose {
    return { root: root(t), links: {}, travels: {} };
  }
  root(start);
  if (Number.isFinite(end)) root(end);
  for (const work of works) {
    root(work.start);
    root(work.end);
  }
  return {
    entity,
    start,
    end,
    root,
    pose,
    cycles: [],
    instants: [],
    rate: () => null,
    frame: (type, id, t) => rig.frame(pose(t), type, id),
  };
}

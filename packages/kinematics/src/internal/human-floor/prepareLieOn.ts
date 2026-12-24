import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import type { IRetainedProps } from "../performance/retainedProps";
import { rigSite, type IRig } from "../performance/retainedRigs";
import { prepareFloorTransfer } from "./prepareFloorTransfer";

const yaw = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
const pitch = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
const zero = { x: 0, y: 0, z: 0 };

/** Transfer along the long axis of a fixed surface. The reverse move
 * reuses the entered seat and the measured lateral rest, including the
 * exact leg fit at the edge. */
export function prepareLieOn(
  action: IHumanAction, part: Extract<IHumanAction.Part, { type: "lieOn" }>,
  rig: IRig, prior: { track: ISupportTrack; exit: ITravelPose } | undefined,
  retained?: IRetainedProps,
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { performer, action: name, entryBase, interval, instants } = action.row;
  const { prop, surface = "surface", edge, rise, position = "supine", start, times } = part.props;
  const fail = (reason: string) => motionFailure(
    "motion.lieOn",
    "contact",
    prop,
    "a measured level surface and the matching seated transfer",
    reason,
  );
  const body = retained?.participants?.get(prop);
  const local = retained?.sites.get(prop)?.get(surface);
  const face = body?.affordances?.find((a) => a.id === surface);
  const side = retained?.sites.get(prop)?.get(edge);
  const shapes = rig.geometry ?? rig.segments;
  if (!body?.fixed || !local || !side || !face?.width || !face.depth || !prior || !shapes ||
      !rig.skeleton || !rig.resolve || entryBase !== (rise ? "lying" : "seated"))
    return fail("Missing edge, supported entry, measured body or stationary surface.");
  const support = prior.track.contacts.find((c) => c.end === interval.start && c.support.kind === "prop" &&
    c.support.subject === prop && c.support.point === (rise ? surface : edge));
  if (!support) return fail("Enter on the requested support.");
  const table = new Map(instants.map((item) => [item.name, item.filmSecond]));
  const knots = [start, ...times].map((time) => table.get(time) ?? NaN);
  if (times.length !== (position === "supine" ? 2 : 1) || knots[0] !== interval.start ||
      knots.some((time, i) => !Number.isFinite(time) || (i > 0 && time <= knots[i - 1]!)))
    return fail("The transfer needs a distinct time for each posture.");
  const base = Rigid.prepareCompose(body.frame)(local);
  if (
    base.rotation.x ||
    base.rotation.z ||
    Math.abs(local.position.y - side.position.y) > Film.FILM_SITE
  )
    return fail("The seat edge and sleeping surface must share a level plane.");
  const poses: ITravelPose[] = [prior.exit];
  const hips = rig.skeleton.bones.find(
    (item) => item.bone === "hips" && item.parent === null,
  )?.rest.translation;
  if (!hips) return fail("Missing hips.");
  if (rise) {
    const source = prior.track;
    if (source.knots.length !== knots.length || !source.contacts.some((c) =>
      c.part === "seat" && c.support.kind === "prop" && c.support.subject === prop && c.support.point === edge))
      return fail("The rise must reverse the entered side transfer.");
    for (const time of source.knots.slice(0, -1).reverse())
      poses.push(source.at(time, true));
  } else {
    const joints = prior.exit.joints.map((joint) =>
      /Leg|Foot|Toes/.test(joint.bone)
        ? { ...joint, flexion: 0, abduction: 0, twist: 0 }
        : joint,
    );
    const straight = rig.resolve({
      skeleton: rig.skeleton.id,
      root: null,
      joints,
    });
    const vectors = shapes.segments.flatMap((segment) => {
      const bone = rigSite(rig, straight, segment.bone);
      return bone
        ? segment.shapes.map((shape) => ({
            bone,
            read: Physics.preparePhysicalShapeBounds(shape),
          }))
        : [];
    });
    const along = pitch(-90);
    const lateral = Q.multiply(
      along,
      yaw(side.position.x < local.position.x ? -90 : 90),
    );
    const place = Rigid.prepareCompose(base);
    for (const rotation of position === "supine"
      ? [lateral, along]
      : [lateral]) {
      const turn = Rigid.prepareCompose({ rotation, position: zero });
      let low = Infinity, left = Infinity, right = -Infinity, back = Infinity, front = -Infinity;
      for (const { read, bone } of vectors) {
        const { min, max } = read(turn(bone));
        low = Math.min(low, min.y);
        left = Math.min(left, min.x);
        right = Math.max(right, max.x);
        back = Math.min(back, min.z);
        front = Math.max(front, max.z);
      }
      if (!Number.isFinite(low) || right - left > face.width + Film.FILM_SITE ||
          front - back > face.depth + Film.FILM_SITE)
        return fail("The lying body's measured exterior does not fit the surface.");
      const root = place({
        rotation,
        position: { x: -(left + right) / 2, y: -low, z: -(back + front) / 2 },
      });
      poses.push({
        root,
        joints,
        limbs: {},
        velocity: null,
        angularVelocity: zero,
      });
    }
  }
  const curves = poses.slice(1).map((pose, i) =>
    prepareFloorTransfer(knots[i]!, knots[i + 1]!, poses[i]!, pose, hips),
  );
  const contacts: Reader.IContact[] = [];
  for (const [i, time] of knots.entries()) {
    if (time > interval.end) break;
    const seated = i === (rise ? knots.length - 1 : 0);
    contacts.push({
      performer,
      action: name,
      counterpart: prop,
      start: time,
      end: i === knots.length - 1 ? interval.end : time,
      part: seated ? "seat" : "back",
      kind: seated ? "seat" : "lie",
      support: { kind: "prop", subject: prop, point: seated ? edge : surface },
    });
  }
  return {
    success: true,
    value: {
      contacts,
      knots,
      footfalls: [],
      at: (time) => curves[time > knots[1]! && curves.length > 1 ? 1 : 0]!(time),
    },
  };
}

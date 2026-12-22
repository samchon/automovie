import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanJoints as Joints,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import type { IRetainedProps } from "../performance/retainedProps";
import { type IRig, rigSite } from "../performance/retainedRigs";
import type { IFloorBearing } from "./IFloorBearing";
import type { IFloorStage } from "./IFloorStage";
import { prepareFloorTrack } from "./prepareFloorTrack";

function table(joints: readonly IAutoMovieJointPose[]): Joints.Angles {
  const angles: Joints.Angles = {};
  for (const { bone, flexion, abduction, twist } of joints) angles[bone] = [flexion ?? 0, abduction ?? 0, twist ?? 0];
  return angles;
}

/**
 * Lie down along a fixed surface from a seat on its edge, or rise the same way back.
 *
 * The body lies in the middle of the surface. One that is longer keeps its head at
 * the head end, so its feet lie past the foot end and bear nothing there.
 */
export function prepareLieOn(
  action: IHumanAction, part: Extract<IHumanAction.Part, { type: "lieOn" }>,
  rig: IRig, prior: { track: ISupportTrack; exit: ITravelPose } | undefined, retained?: IRetainedProps,
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { row } = action;
  const { prop, surface = "surface", edge, rise, position = "supine", start, times } = part.props;
  function fail(reason: string): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
    return motionFailure("motion.lieOn", "contact", prop, "a measured level surface and the matching seated transfer", reason);
  }
  const body = retained?.participants?.get(prop);
  const local: IAutoMovieRigidTransform | undefined = retained?.sites.get(prop)?.get(surface);
  const side: IAutoMovieRigidTransform | undefined = retained?.sites.get(prop)?.get(edge);
  const face = body?.affordances?.find((item): boolean => item.id === surface);
  const solids = rig.geometry ?? rig.segments;
  if (!body?.fixed || !local || !side || !face?.width || !face.depth || !prior || !solids ||
      !rig.skeleton || !rig.resolve || row.entryBase !== (rise ? "lying" : "seated"))
    return fail("Missing edge, supported entry, measured body or stationary surface.");
  if (!prior.track.contacts.some(({ end, support }: Reader.IContact): boolean => end === row.interval.start && support.kind === "prop" &&
      support.subject === prop && support.point === (rise ? surface : edge))) return fail("Enter on the requested support.");
  const clock: ReadonlyMap<string, number> = new Map(row.instants.map(({ name, filmSecond }): [string, number] => [name, filmSecond]));
  const seconds: readonly number[] = [start, ...times].flatMap((name: string): number | readonly number[] => clock.get(name) ?? []);
  if (times.length !== (position === "supine" ? 2 : 1) || seconds.length !== times.length + 1 || seconds[0] !== row.interval.start)
    return fail("The transfer needs a distinct time for each posture.");
  const base: IAutoMovieRigidTransform = Rigid.prepareCompose(body.frame)(local);
  if (base.rotation.x || base.rotation.z || Math.abs(local.position.y - side.position.y) > Film.FILM_SITE)
    return fail("The seat edge and sleeping surface must share a level plane.");

  const seat: IFloorBearing = { part: "seat", site: rig.sites.has("seat") ? "seat" : "hips", kind: "seat",
    support: { kind: "prop", subject: prop, point: edge } };
  const back: IFloorBearing = { part: "back", site: rig.sites.has("back") ? "back" : "chest", kind: "lie" };
  function stage(k: number, { root, joints }: Pick<ITravelPose, "root" | "joints">, bearing: IFloorBearing): IFloorStage {
    return { second: seconds[k]!, rotation: root.rotation, root: root.position, joints: table(joints), bearings: [bearing] };
  }
  const stages: IFloorStage[] = [stage(0, prior.exit, rise ? back : seat)];
  if (rise) {
    // The way down, read backwards, so both ways pass the same postures.
    const passed: readonly number[] = prior.track.knots.slice(0, -1).reverse();
    if (passed.length < times.length || !prior.track.contacts.some(({ part: name, support }: Reader.IContact): boolean => name === "seat" &&
        support.kind === "prop" && support.subject === prop && support.point === edge))
      return fail("The rise must reverse the entered side transfer.");
    for (const k of times.keys()) stages.push(stage(k + 1, prior.track.at(passed[k]!, false), k === times.length - 1 ? seat : back));
  } else {
    const joints: readonly IAutoMovieJointPose[] = prior.exit.joints.map((joint: IAutoMovieJointPose): IAutoMovieJointPose =>
      /Leg|Foot|Toes/.test(joint.bone) ? { ...joint, flexion: 0, abduction: 0, twist: 0 } : joint);
    const straight = rig.resolve({ skeleton: rig.skeleton.id, root: null, joints: [...joints] });
    const along: IAutoMovieQuaternion = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90);
    const lateral: IAutoMovieQuaternion = Q.multiply(along,
      Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(side.position.x < local.position.x ? -90 : 90));
    for (const [k, rotation] of (position === "supine" ? [lateral, along] : [lateral]).entries()) {
      const turn = Rigid.prepareCompose({ rotation, position: { x: 0, y: 0, z: 0 } });
      let low: number = Infinity, left: number = Infinity, right: number = -Infinity, head: number = Infinity, foot: number = -Infinity;
      for (const { bone, shapes } of solids.segments) {
        const frame: IAutoMovieRigidTransform | undefined = rigSite(rig, straight, bone);
        if (frame) for (const shape of shapes) {
          const { min, max } = Physics.preparePhysicalShapeBounds(shape)(turn(frame));
          low = Math.min(low, min.y);
          left = Math.min(left, min.x);
          right = Math.max(right, max.x);
          head = Math.min(head, min.z);
          foot = Math.max(foot, max.z);
        }
      }
      if (low === Infinity) return fail("The body has no measured solid.");
      const z: number = foot - head > face.depth ? -face.depth / 2 - head : -(head + foot) / 2;
      stages.push(stage(k + 1, { root: Rigid.prepareCompose(base)({ rotation, position: { x: -(left + right) / 2, y: -low, z } }), joints }, back));
    }
  }
  const last: IFloorStage = stages.at(-1)!;
  if (last.second < row.interval.end) stages.push({ ...last, second: row.interval.end });
  const track = prepareFloorTrack({ row, rig, joints: prior.exit.joints }, { stages, floor: base.position.y,
    support: { kind: "prop", subject: prop, point: surface }, counterpart: prop });
  // A rise reads the declared times alone to go back over the same postures.
  return track.success ? { success: true, value: { ...track.value, knots: seconds } } : track;
}

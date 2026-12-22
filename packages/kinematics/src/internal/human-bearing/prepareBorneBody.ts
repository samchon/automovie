import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { floorAttitude } from "../floor-descent/floorAttitude";
import type { IFloorRest } from "../floor-descent/IFloorRest";
import { prepareFloorLowest } from "../floor-descent/prepareFloorLowest";
import { prepareFloorRests } from "../floor-descent/prepareFloorRests";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { RideRoot } from "../human-ride/RideRoot";
import type { RideState } from "../human-ride/RideState";
import { motionFailure } from "../motion/motionFailure";
import { bodySurface } from "./bodySurface";
import type { IBorneSeat } from "./IBorneSeat";
import type { ICouple } from "./ICouple";
import type { IPosedBody } from "./IPosedBody";
import { keyPosture } from "./keyPosture";
import { seatBorne } from "./seatBorne";
import { settleBorne } from "./settleBorne";

type Result<T> = IAutoMovieResult<T, IAutoMovieCompilerFinding, null>;
type Joints = ReadonlyMap<Bone, IAutoMovieJointPose>;

const UP: Vector = { x: 0, y: 1, z: 0 };
const POSTURES = { supine: "supine", prone: "prone", left: "lateralLeft", right: "lateralRight" } as const;

/** What {@link prepareBorneBody} states of the borne body. */
interface IBorneBody {
  /** The reference of the body from the lift until it moves by itself again. */
  readonly at: RideRoot;
  /** Every body of the coupling as the reference shows it. */
  shown(performer: string, instant: Reader.IInstant): IPosedBody | null;
  /** The body on its bearers. */
  seated(instant: Reader.IInstant): Result<{ readonly body: IPosedBody; readonly place: IBorneSeat.IPlace }>;
  /** How it lies in the end, null for a body that is set on its feet. */
  readonly rest: IFloorRest | null;
}

/**
 * Prepare the reference of a borne body.
 *
 * The body rides where its keys put it on the bearers, whatever these do, so a
 * walk carries it along. The pelvis comes there and goes away at minimum jerk
 * while the attitude and the limbs turn over the same share. The way bows out
 * along the surface of the bearer by as much as the body is thick over its
 * resting region. It goes down onto the floor beneath the place where it rode, or
 * onto its feet where its next action begins, and stays there until then.
 *
 * @param row The action of the borne body.
 * @param until Film second at which the borne body moves by itself again.
 */
export function prepareBorneBody(
  context: IGoalContext, couple: ICouple, row: Reader.IAction, until: number,
): Result<IBorneBody> {
  const { borne, bearers, down, from, start, end, to } = couple;
  const fail = (reason: string, kind: "reference" | "service" = "reference") => motionFailure("motion.bearPerson", kind, borne,
    "measured bodies in the scene", reason, [row.action]);
  const rig = context.rigs.get(borne);
  const rigs = bearers.map(({ performer }) => context.rigs.get(performer));
  const skeleton = rig?.skeleton;
  const resolve = rig?.resolve;
  if (!rig || !skeleton || !resolve || rigs.some((other) => !other)) return fail("A body of the coupling has no rig.");
  const first = bearers[0]!;
  const posture: Joints | null = keyPosture(first.key, rig, rigs[0]!);
  if (!posture) return fail("The legs straddle a body whose breadth is not measured.");
  const lain: IFloorRest | string | null = down.type === "lie" ? prepareFloorRests(rig)(POSTURES[down.side ?? "supine"]) : null;
  if (typeof lain === "string") return fail(lain, "service");
  const rest: IFloorRest | null = lain;
  const lowest = rest && prepareFloorLowest(rig, rest.bearings, false);
  if (rest && !lowest) return fail("The body that is laid down has no measured surface.");
  const { share } = Sampling.prepareMinimumJerk();

  function pose(base: IAutoMoviePose | undefined, joints: Joints): IAutoMoviePose {
    return { ...base ?? { skeleton: skeleton!.id, root: null }, joints:
      [...(base?.joints ?? []).filter(({ bone }) => !joints.has(bone)), ...joints.values()] };
  }
  function posed(performer: string, instant: Reader.IInstant): IPosedBody | null {
    const actor = context.base(performer, instant);
    const of = context.rigs.get(performer);
    return actor?.bones && of ? { rig: of, root: actor.root, bones: actor.bones } : null;
  }
  function seated(instant: Reader.IInstant): ReturnType<IBorneBody["seated"]> {
    const seats: IBorneSeat[] = [];
    for (const { performer, key } of bearers) {
      const bearer: IPosedBody | null = posed(performer, instant);
      if (!bearer) return fail("A bearer has no pose.");
      seats.push({ key, bearer });
    }
    const bones = resolve!(pose(context.base(borne, instant)?.motion?.pose, posture!));
    const place: IBorneSeat.IPlace | string = seatBorne(rig!, bones, seats);
    return typeof place === "string" ? fail(place) : { success: true, value: { place, body: { rig: rig!, root: place.root, bones } } };
  }
  /** The body on the floor beneath a place where it rode. */
  function laid(rode: IPosedBody, lying: IFloorRest, instant: Reader.IInstant): Frame | null {
    const bearer: IPosedBody | null = posed(first.performer, instant);
    if (!bearer) return null;
    const rotation: IAutoMovieQuaternion = Q.multiply(
      floorAttitude(bearer.root.rotation, first.key.turn, lying.pitch, 0), Q.prepareAxisAngle(UP)(lying.turn));
    const bones = resolve!(pose(undefined, angles(lying.joints)));
    const hips: Vector = Q.rotateVector(rotation, bones[Index.hips]!.worldPosition);
    const above: Vector = Rigid.preparePoint(rode.root)(rode.bones[Index.hips]!.worldPosition);
    return { rotation, position: { x: above.x - hips.x, y: bearer.root.position.y - lowest!(bones, rotation), z: above.z - hips.z } };
  }
  function read(instant: Reader.IInstant): Result<RideState | null> {
    const { filmSecond: t, side } = instant;
    const left: boolean = side === "left" || (side === undefined && t === context.terminal);
    if (t < from || t > until || (t === from && left) || (t === until && !left)) return { success: true, value: null };
    // A body that is down stays where its bearers have put it.
    const now: Reader.IInstant = t > to ? { filmSecond: to, side: "left" } : instant;
    const ride = seated(now);
    if (!ride.success) return ride;
    const { body } = ride.value;
    const state = (root: Frame, joints: Joints): Result<RideState> =>
      ({ success: true, value: { root, velocity: null, angularVelocity: null, legs: [...joints.values()] } });
    if (start <= t && t <= end) return state(body.root, posture!);
    const own = context.base(borne, instant);
    if (!own?.bones) return fail("The borne body has no pose of its own.");
    const near: number = t < start ? (t - from) / (start - from) : t < to ? (to - t) / (to - end) : 0;
    const s: number = share(near);
    const floor: Frame | null = t < start ? own.root : rest ? laid(body, rest, now) : stands;
    if (!floor) return fail("A bearer has no pose.");
    const goal: Joints = t > end && rest ? angles(rest.joints) : new Map();
    const before: Joints = new Map(own.motion?.pose.joints.map((joint) => [joint.bone, joint]));
    const joints = new Map([...new Set([...posture!.keys(), ...goal.keys()])].map((bone): [Bone, IAutoMovieJointPose] => {
      const a: IAutoMovieJointPose | undefined = goal.get(bone) ?? before.get(bone);
      const b: IAutoMovieJointPose | undefined = posture!.get(bone) ?? before.get(bone);
      const mix = (axis: "flexion" | "abduction" | "twist"): number => (a?.[axis] ?? 0) + ((b?.[axis] ?? 0) - (a?.[axis] ?? 0)) * s;
      return [bone, { bone, flexion: mix("flexion"), abduction: mix("abduction"), twist: mix("twist") }];
    }));
    const hips: Vector | undefined = body.bones[Index.hips]?.worldPosition;
    if (!hips) return fail("The borne body has no pelvis.");
    const rotation: IAutoMovieQuaternion = Q.prepareSlerp(floor.rotation, body.root.rotation)(s);
    // The bow rises and falls once, at rest at both ends of the way.
    const centre: Vector = V.addScaled(
      V.prepareLerp(Rigid.preparePoint(floor)(hips), Rigid.preparePoint(body.root)(hips))(s), clear(now), share(1 - Math.abs(2 * near - 1)));
    return state({ rotation, position: V.subtract(centre, Q.rotateVector(rotation, hips)) }, joints);
  }
  /** The bow of the way: off the surface of the first bearer by the thickness of the borne body. */
  function clear(instant: Reader.IInstant): Vector {
    const { rests, on } = first.key;
    const bearer: IPosedBody | null = posed(first.performer, instant);
    const surface: Frame | null = on !== undefined && bearer ? bodySurface(bearer, on) : null;
    const socket = rests === undefined ? undefined : rig!.sites.get(rests);
    return surface && socket ? Q.rotateVector(surface.rotation, V.scale(UP, V.length(socket.frame.position))) : V.scale(UP, 0);
  }
  const probe = seated({ filmSecond: start });
  if (!probe.success) return probe;
  // The next action of the body tells where it stands. After the last one it stands beside its bearers.
  let stands: Frame | null = null;
  if (!rest) {
    const last: Reader.IInstant = { filmSecond: to, side: "left" };
    const ride = seated(last);
    if (!ride.success) return ride;
    stands = (until < context.terminal ? context.base(borne, { filmSecond: until, side: "right" })?.root : undefined) ??
      settleBorne(ride.value.body, bearers.map(({ performer, key }) => ({ key, bearer: posed(performer, last)! })));
    if (!stands) return fail("The body stands down beside a body whose breadth and depth are not measured.");
  }
  return { success: true, value: { at: read, seated, rest, shown(performer, instant) {
    if (performer !== borne) return posed(performer, instant);
    const state = read(instant);
    if (!state.success) return null;
    if (!state.value) return posed(performer, instant);
    const joints: Joints = new Map(state.value.legs!.map((joint) => [joint.bone, joint]));
    return { rig, root: state.value.root, bones: resolve(pose(context.base(borne, instant)?.motion?.pose, joints)) };
  } } };
}

/** The joints of a floor posture as a pose holds them. */
function angles(joints: IFloorRest["joints"]): Joints {
  return new Map(Object.entries(joints).map(([bone, turn]) => {
    const [flexion, abduction, twist] = turn!;
    return [bone as Bone, { bone: bone as Bone, flexion, abduction, twist }];
  }));
}

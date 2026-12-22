import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotations,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { goalFrame } from "../human-goals/goalFrame";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { handSurface } from "../human-hand/handSurface";
import { layHand } from "../human-hand/layHand";
import { prepareHandVisit } from "../human-hand/prepareHandVisit";
import { shapedHand } from "../human-hand/shapedHand";
import { motionFailure } from "../motion/motionFailure";
import { stretchedReach } from "./stretchedReach";

const ORIGIN: Vector = V.create(0, 0, 0);
const Y: Vector = V.create(0, 1, 0);
const Z: Vector = V.create(0, 0, 1);

/**
 * Prepare the way of a hand that points at a target.
 *
 * The straight index finger, from its knuckle through its tip, lies on the line
 * from the shoulder to the target. The hand is as far out on that line as an arm
 * goes that is all but straight, and nearer where the tip would pass the target.
 * A roll about the finger leaves the line where it is, so the body chooses it.
 */
export function prepareReachPoint(
  context: IGoalContext,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "reachPoint" }>["props"],
): IAutoMovieResult<IGoalTrack, IAutoMovieCompilerFinding, null> {
  const { performer, action, entry: start, interval } = row;
  const { side, target, times } = props;
  const read = (name: string): number | undefined => row.instants.find((instant) => instant.name === name)?.filmSecond;
  const arrival: number | undefined = read(times.point);
  const back: number | null | undefined = times.relax === undefined ? null : read(times.relax);
  if (arrival === undefined || back === undefined || (back !== null && back < arrival))
    return motionFailure("motion.point", "timing", times.point, "a pointing instant before the arm relaxes",
      "The pointing clock is incomplete or reversed.", [action, side]);

  const rig = context.rigs.get(performer);
  const met: Reader.IInstant = arrival < interval.end ? { filmSecond: arrival } : { filmSecond: interval.end, side: "left" };
  const owner: Reader.ISubject | undefined = context.base(performer, met);
  const straight: Reader.ISubject | undefined = rig && owner && shapedHand(rig, owner, side, "point");
  const wrist = straight?.bones?.[Index[`${side}Hand`]];
  const knuckle = straight?.bones?.[Index[`${side}IndexProximal`]];
  const reach: number | null = rig && straight ? stretchedReach(rig, straight, side) : null;
  const tip: Frame | null = rig && straight ? handSurface(rig, straight, side, "indexTip") : null;
  const palm = rig?.sites.get(side === "left" ? "gripLeft" : "gripRight");
  if (!rig || !owner || !wrist || !knuckle || reach === null || !tip || !palm)
    return motionFailure("motion.point", "reference", performer, "a posed arm with a measured index finger",
      "The performer has no finger to point with.", [action, side]);

  const base: Vector = Rigid.prepareLocalPoint(Rigid.bone(wrist))(knuckle.worldPosition);
  const finger: Vector = V.subtract(tip.position, base);
  const length: number = V.length(finger);
  const ray: Vector = V.scale(finger, 1 / length);
  const ahead: number = V.dot(base, ray);
  /** From the shoulder to the knuckle, with the wrist as far away as the arm reaches. */
  const stretched: number = ahead + Math.sqrt(Math.max(0, reach * reach - V.dot(base, base) + ahead * ahead));

  /** The line from the shoulder to the target. */
  const line = (instant: Reader.IInstant, actor: Reader.ISubject):
    IAutoMovieResult<{ from: Vector; way: Vector; distance: number }, IAutoMovieCompilerFinding, null> => {
    const at = goalFrame(context, target, instant, actor);
    if (!at.success) return at;
    const upper = actor.bones?.[Index[`${side}UpperArm`]];
    const from: Vector | undefined = upper && Rigid.preparePoint(actor.root)(upper.worldPosition);
    const distance: number = from ? V.distance(from, at.value.position) : 0;
    return from && distance > 0
      ? { success: true, value: { from, distance, way: V.scale(V.subtract(at.value.position, from), 1 / distance) } }
      : motionFailure("motion.point", "parameter", performer, "a target apart from the shoulder",
        "The arm has no direction to point in.", [action, "target"]);
  };
  const first = line(met, owner);
  if (!first.success) return first;
  const aimed: Rotation = Rotations.shortestArcBetween(Y, first.value.way);
  // Turned on from where it points first, the frame of the line never spins about it.
  const follow = Rotations.prepareShortestArcFrom(first.value.way);
  const knuckleAt = ({ from, way, distance }: { from: Vector; way: Vector; distance: number }): Frame => ({
    position: V.addScaled(from, way, Math.min(stretched, distance - length)), rotation: Q.multiply(follow(way), aimed) });

  const { hand, free } = layHand({ context, rig, owner, side,
    surface: { position: base, rotation: Rotations.aimPlane(Y, Z, ray, Q.rotateVector(palm.frame.rotation, Y), 0) },
    arrangements: [{ socket: { position: ORIGIN, rotation: Q.identity() },
      motions: [{ type: "turn", axis: Y, point: ORIGIN, least: -180, most: 180 }] }],
    keys: [{ time: arrival, pose: knuckleAt(first.value) }] });
  return prepareHandVisit({
    context, row, side, start, arrival, release: back === null ? Math.max(arrival, interval.end) : arrival, back,
    contact: () => base, free: () => ({ share: 1, motions: free }),
    place(instant, actor) {
      const live = line(instant, actor);
      return live.success ? Rigid.prepareCompose(knuckleAt(live.value))(hand) : null;
    },
  });
}

import {
  AutoMovieGeometryHumanoidRomOperations as Humanoid,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotations,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { armReachRadius } from "../human-action/armReachRadius";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import { goalFrame } from "./goalFrame";
import { handSite } from "./handSite";
import { prepareHandVisit } from "./prepareHandVisit";

const Y: Vector = V.create(0, 1, 0);
const Z: Vector = V.create(0, 0, 1);

/**
 * Point a hand at a target out of touch.
 *
 * The straight index finger, from its knuckle through its tip, lies on the line
 * from the shoulder to the target. The hand is as far out on that line as the
 * stretched arm takes it, and nearer where the tip would pass the target. A roll
 * about the finger leaves the line where it is; the palm faces down as far as
 * the arm lets it.
 */
export function prepareReachPoint(
  context: IGoalContext,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "reachPoint" }>["props"],
): IAutoMovieResult<IGoalTrack, IAutoMovieCompilerFinding, null> {
  const { performer, action, interval } = row;
  const { side, target, times } = props;
  const clock = new Map(
    row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
  );
  const arrival = clock.get(times.point);
  const back = times.relax === undefined ? undefined : clock.get(times.relax);
  if (
    arrival === undefined ||
    (times.relax !== undefined &&
    back === undefined)
  )
    return motionFailure("motion.point", "timing", times.point, "a pointing instant before the arm relaxes",
      "The pointing clock is incomplete.", [action, side]);

  const rig = context.rigs.get(performer);
  const met: Reader.IInstant = arrival < interval.end
    ? { filmSecond: arrival }
    : { filmSecond: interval.end, side: "left" };
  const owner = context.base(performer, met);
  const bones = owner?.bones;
  const upper = bones?.[Index[`${side}UpperArm`]];
  const lower = bones?.[Index[`${side}LowerArm`]];
  const wrist = bones?.[Index[`${side}Hand`]];
  const knuckle = bones?.[Index[`${side}IndexProximal`]];
  const tip = rig && bones
    ? rigSite(rig, bones, handSite(side, "indexTip"))
    : undefined;
  const palm = rig && bones
    ? rigSite(rig, bones, handSite(side, "palm"))
    : undefined;
  if (!owner || !upper || !lower || !wrist || !knuckle || !tip || !palm)
    return motionFailure("motion.point", "reference", performer, "a posed arm with a measured index finger",
      "The performer has no finger to point with.", [action, side]);
  const local = Rigid.prepareRelative(Rigid.bone(wrist));
  const base: Vector = local({
    position: knuckle.worldPosition,
    rotation: knuckle.worldRotation,
  }).position;
  const finger: Vector = V.subtract(local(tip).position, base);
  const length: number = V.length(finger);
  const ray: Vector = V.scale(finger, 1 / length);
  const constraint = rig?.skeleton?.bones.find(({ bone }) => bone === `${side}LowerArm`)?.constraint ??
    Humanoid.DEFAULT_HUMANOID_ROM[`${side}LowerArm`];
  const reach: number = armReachRadius(
    V.distance(upper.worldPosition, lower.worldPosition),
    V.distance(lower.worldPosition, wrist.worldPosition),
    { type: "bend", least: Math.max(0, constraint?.flexion?.min ?? 0) },
  );
  // From the shoulder to the knuckle, with the wrist as far away as the arm reaches.
  const ahead: number = V.dot(base, ray);
  const stretched: number = ahead +
    Math.sqrt(Math.max(0, reach * reach - V.dot(base, base) + ahead * ahead));

  /** The knuckle on the line from the shoulder to the target, +Y along the line. */
  const line = (instant: Reader.IInstant, actor: Reader.ISubject):
    IAutoMovieResult<{ knuckle: Vector; way: Vector }, IAutoMovieCompilerFinding, null> => {
    const at = goalFrame(context, target, instant, actor);
    if (!at.success) return at;
    const shoulder = actor.bones?.[Index[`${side}UpperArm`]];
    const from = shoulder &&
      Rigid.preparePoint(actor.root)(shoulder.worldPosition);
    const distance: number = from ? V.distance(from, at.value.position) : 0;
    if (!from || !(distance >
      0)) return motionFailure("motion.point", "parameter", performer, "a target apart from the shoulder",
      "The arm has no direction to point in.", [action, "target"]);
    const way: Vector = V.scale(
      V.subtract(at.value.position, from),
      1 / distance,
    );
    return {
      success: true,
      value: {
        way,
        knuckle: V.addScaled(from, way, Math.min(stretched, distance - length)),
      },
    };
  };
  const first = line(met, owner);
  if (!first.success) return first;
  const aimed = Rotations.shortestArcBetween(Y, first.value.way);
  // Turned on from where it points first, the frame of the line never spins about it.
  const follow = Rotations.prepareShortestArcFrom(first.value.way);
  const down: Vector = Q.rotateVector(Q.inverse(aimed), { x: 0, y: -1, z: 0 });
  const material: Frame = {
    position: base,
    rotation: Rotations.aimPlane(
      Y,
      Z,
      ray,
      Q.rotateVector(local(palm).rotation, Y),
      0,
    ),
  };
  return prepareHandVisit(context, row, {
    side,
    start: row.entry,
    arrival,
    release: back === undefined ? Math.max(arrival, interval.end) : arrival,
    back,
    material,
    preferred: Math.atan2(down.x, down.z) / Q.DEG2RAD,
    decisive: [arrival],
    place(instant, actor) {
      const live = line(instant, actor);
      return live.success
        ? {
            success: true,
            value: {
              position: live.value.knuckle,
              rotation: Q.multiply(follow(live.value.way), aimed),
            },
          }
        : live;
    },
  });
}

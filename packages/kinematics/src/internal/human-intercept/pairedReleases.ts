import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { motionFailure } from "../motion/motionFailure";
import { type IRig, rigsOf, rigSite } from "../performance/retainedRigs";
import type { IRelease } from "../projectile-flight/IRelease";
import type { IPairedRelease } from "./IPairedRelease";

/**
 * Place the ball of each throw that follows a catch in both palms.
 *
 * Such a throw can depend only on a secured ball and the paired hand marks of
 * the new thrower. A ball never turns in the hands, so it leaves with the
 * attitude in which it came. The launch for which the catch was placed may
 * have another one, because what follows the throw can alter the thrower's
 * pose at the release.
 *
 * @param played The releases of this performance that do not follow such a catch.
 * @returns The onward throws by the event of the release that each one caught.
 */
export function pairedReleases(
  humans: readonly IHumanAction[],
  reader: Reader,
  arms: readonly IGoalTrack[],
  played: readonly Pick<IRelease, "row" | "prop" | "time" | "frame">[],
): IAutoMovieResult<Map<string, IPairedRelease>, IAutoMovieCompilerFinding, null> {
  const result = new Map<string, IPairedRelease>();
  // In film order, so that a ball passed on several times keeps the attitude of its first throw.
  const catches = humans.flatMap(({ intercept }) => intercept ?? []).sort((a, b) => a.clock.caught - b.clock.caught);
  for (const intercept of catches) {
    if (!intercept.release || intercept.part.props.receiver.type !== "palms") continue;
    const { performer, release, clock } = intercept;
    const { prop } = intercept.part.props;
    const next = humans.find(({ row }) => row.performer === performer && row.overlay === null &&
      row.entry === clock.secured);
    if (!next) continue;
    const { row, parts } = next;
    const part = parts.find((item) => item.type === "custodyLaunch" && item.props.prop === prop);
    if (part?.type !== "custodyLaunch" || !part.props.holding) continue;
    const { props } = part;
    const time = row.instants.find((item) => item.name === props.time)?.filmSecond;
    const { sphere, attitude } = release.launch;
    const thrown = [...played, ...result.values()].find((item) => item.prop === prop &&
      item.row.performer === release.event.actor && item.time === release.event.filmSecond);
    if (!thrown) return motionFailure("motion.intercept", "reference", prop, "the played release of the caught ball",
      "No release of this performance throws the ball that both palms catch.", ["against"]);
    const { rotation } = thrown.frame;
    const rig = rigsOf(reader)?.get(performer);
    const tracks = arms.filter((arm) => arm.performer === performer && arm.action === row.action &&
      arm.start === row.entry);
    const a = tracks.find((item) => item.limb === "leftArm")?.freeArm?.stages;
    const b = tracks.find((item) => item.limb === "rightArm")?.freeArm?.stages;
    if (!rig || !sphere || attitude || !time || props.swing || props.from ||
        props.start !== undefined || !props.sides.includes("left") || !props.sides.includes("right") ||
        tracks.length !== 2 || !a || !b || a[1]?.start !== time || b[1]?.start !== time ||
        !a[0] || a[0].start !== b[0]?.start || row.entry >= a[0].start || a[0].start >= time ||
        !a.slice(0, 2).every((stage, i) => stage.start === stage.end && stage.start === b[i]?.end))
      return motionFailure("motion.intercept", "service", prop, "two measured palm marks before a direct release",
        "The paired handover needs a settled catch and both palm paths through the stroke.");
    const marks: IPairedRelease["marks"][number][] = [];
    const offset = Q.rotateVector(rotation, sphere.centre);
    for (const filmSecond of [a[0].start, time]) {
      const sample = reader.read({ filmSecond });
      if (!sample.success) return sample;
      const actor = sample.value.performers.find((item) => item.id === performer);
      const elbow = (name: string) => actor?.bones && rigSite(rig, actor.bones, name);
      const left = actor && statedPalm(rig, actor, "left"), right = actor && statedPalm(rig, actor, "right");
      const le = elbow("leftLowerArm"), re = elbow("rightLowerArm");
      if (!actor || !left || !right || !le || !re)
        return motionFailure("motion.intercept", "reference", performer, "two stated palms and posed elbows",
          "The passing arm has no registered material frame.");
      const world = Rigid.prepareCompose(actor.root);
      const centre = V.prepareLerp(left.position, right.position)(0.5);
      for (const side of ["left", "right"] as const) {
        const palm = side === "left" ? left : right;
        const fromPalm = Rigid.preparePoint(palm)({ x: 0, y: sphere.radius, z: 0 });
        const prior = marks[0]?.[side];
        const tangent = { x: 0, y: 0, z: 1 };
        // Nanometre-scale roundoff in the stated frames is admissible. A real
        // gap or a change of grip requires a new registration.
        if (V.distance(centre, fromPalm) > 1e-8 || (prior && V.distance(
          Q.rotateVector(prior.rotation, tangent), Q.rotateVector(palm.rotation, tangent)) > 1e-8))
          return motionFailure("motion.intercept", "reach", prop, "opposed palms tangent to the ball",
            "The two stated palms do not register the same sphere.");
      }
      marks.push({ time: filmSecond, ball: { position: V.subtract(centre, offset), rotation },
        left, right, leftPole: world(le), rightPole: world(re) });
    }
    result.set(release.event.id, { row, props, time, prop, frame: marks[1]!.ball, marks });
  }
  return { success: true, value: result };
}

/**
 * Where the arm of a body is to hold its palm, null for an arm without an exact place.
 *
 * The posed palm misses that place by what the body solve leaves. Two such
 * misses would look like a gap between the hands and the ball.
 */
function statedPalm(rig: IRig, { limbs }: Reader.ISubject, side: AutoMovieHumanSide): Frame | null {
  const goal = limbs.find(({ limb }) => limb === `${side}Arm`);
  const palm = rig.sites.get(side === "left" ? "palmLeft" : "palmRight");
  return goal?.reach === "exact" && goal.orientationErrorDegrees !== null && palm?.bone === `${side}Hand`
    ? Rigid.prepareCompose(goal.requested)(palm.frame) : null;
}

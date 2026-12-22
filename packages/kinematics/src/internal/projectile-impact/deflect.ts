import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
  IAutoMovieResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import { AutoMoviePhysicsPhysicalAirOperations as Air } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import type { IFlightBody } from "../projectile-flight/IFlightBody";
import { incomingInstants } from "../projectile-flight/incomingInstants";
import { incomingVelocity } from "../projectile-flight/incomingVelocity";
import type { IStrikingSurface } from "./IStrikingSurface";

/**
 * The velocity of a ball after it has come off a moving part of the body.
 *
 * The ball keeps the declared share of its normal speed relative to the surface.
 * The declaration states no rubbing, so the speed along the surface stays unless
 * the ball names a friction of its own. A surface that moves away from the ball
 * gives it nothing.
 *
 * @param incoming The velocity of the ball up to the contact.
 */
export function deflect(
  reader: Reader,
  row: Reader.IAction,
  time: number,
  { bone, material, normal }: IStrikingSurface,
  centre: Vector,
  incoming: Vector,
  { sphere, body, inertia }: IFlightBody,
  restitution: number | undefined,
): IAutoMovieResult<Vector, IAutoMovieCompilerFinding, null> {
  const share: number | undefined = restitution ?? body?.restitution;
  if (!sphere || share === undefined) return motionFailure("motion.impact", "reference", row.performer,
    "a ball with a measured or declared restitution", "Nothing states how fast the ball leaves the body.", ["aim", "restitution"]);
  let since: number = reader.interval.start;
  for (const { filmSecond } of row.instants) if (filmSecond < time) since = Math.max(since, filmSecond);
  const instants: ReturnType<typeof incomingInstants> = incomingInstants(since, time, reader.interval.start);
  if (!instants) return motionFailure("motion.impact", "timing", time, "a phase that leads up to the contact",
    "The clock cannot resolve the motion of the body before the contact.", ["time"]);

  const places: Vector[] = [];
  for (const instant of [{ filmSecond: instants.start }, { filmSecond: instants.mid }, { filmSecond: time, side: "left" as const }]) {
    const sample: ReturnType<Reader["read"]> = reader.read(instant);
    if (!sample.success) return sample;
    const actor: Reader.ISubject | undefined = sample.value.performers.find((item) => item.id === row.performer);
    const joint: IAutoMovieResolvedBone | undefined = actor?.bones?.[Index[bone]];
    if (!actor || !joint) return motionFailure("motion.impact", "reference", bone, "a posed striking part",
      "The motion of the surface cannot be observed.", ["effector"]);
    places.push(Rigid.preparePoint(Rigid.prepareCompose(actor.root)(Rigid.bone(joint)))(material));
  }
  const surface: Vector = incomingVelocity(instants.start, instants.mid, time, places[0]!, places[1]!, places[2]!);
  // A contact that already parts leaves the ball its velocity.
  if (V.dot(V.subtract(incoming, surface), normal) >= 0) return { success: true, value: { ...incoming } };

  const friction: number = sphere.tangentialFriction ?? 0;
  const ratio: ReturnType<NonNullable<IFlightBody["inertia"]>> | undefined = friction > 0 ? inertia?.() : undefined;
  if (ratio && !ratio.success) return ratio;
  if (friction > 0 && !ratio) return motionFailure("motion.impact", "reference", row.performer,
    "the ball's measured inertia ratio", "A rubbing contact changes both speed and spin.", ["aim"]);
  const response: ReturnType<typeof Air.resolveSphereImpactResponse> = Air.resolveSphereImpactResponse(
    { id: bone, time, normal, point: places[2]!, before: { position: centre, velocity: incoming } }, surface, sphere.radius,
    // Without friction no spin arises, and the inertia ratio has no effect.
    { restitution: share, friction, gyration: ratio?.value ?? 2 / 3 }, { x: 0, y: 0, z: 0 });
  return response ? { success: true, value: response.after.velocity } : motionFailure("motion.impact", "range",
    share, "a restitution from zero to one and an admissible inertia ratio", "The contact has no resolved impulse.",
    ["aim", "restitution"]);
}

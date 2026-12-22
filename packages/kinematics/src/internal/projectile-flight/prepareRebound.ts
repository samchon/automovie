import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionPropLaunch as Launch,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsPhysicalAirOperations as Air } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import type { IFlightBody } from "./IFlightBody";
import type { IFloor } from "./IFloor";
import type { IRelease } from "./IRelease";
import { patchBelow } from "./patchBelow";
import type { prepareLaunch } from "./prepareLaunch";
import { reboundPlane } from "./reboundPlane";

/**
 * Bind the released and recaptured registrations before flight replaces the prop reader.
 *
 * A hand that takes the ball elsewhere pushes it that way too. The friction of
 * the bounce then turns a part of that speed into spin, which the push makes up for.
 *
 * @param floor The placed ground, whose finish a bounce to another place rubs on.
 */
export function prepareRebound(
  release: Parameters<typeof prepareLaunch>[0],
  reader: Reader,
  releases: ReadonlyMap<string, Pick<IRelease, "time">>,
  { body, sphere, inertia, friction }: IFlightBody,
  floor?: IFloor,
): IAutoMovieResult<{
  caught: number;
  position: IAutoMovieVector3;
  velocity: IAutoMovieVector3;
  rebound: Launch.IRebound;
}, IAutoMovieCompilerFinding, null> {
  const { prop, props, frame, row, time } = release;
  const { aim } = props;
  const caught = aim.type === "rebound" && row.instants.find((item) => item.name === aim.time)?.filmSecond;
  const grip: Reader.ICustody | undefined = reader.custody.find((item) => item.prop === prop && item.interval.start === caught);
  const side: AutoMovieHumanSide | undefined = grip?.site === "gripRight" ? "right" : grip?.site === "gripLeft" ? "left" : undefined;
  if (!side || !caught || !grip || grip.moving)
    return motionFailure("motion.flight", "reference", prop, "a stationary hand registration at the return",
      "The returning grip must have a resolved side, frame and time.");
  if (!sphere || body?.restitution === undefined)
    return motionFailure("motion.flight", "reference", prop, "a spherical body with normal restitution",
      !sphere ? "The rebound has no measured collision sphere." : "The body has no normal restitution.");
  if (body.drag || aim.type !== "rebound")
    return motionFailure("motion.flight", "service", prop, "a drag-free return",
      "No law inverts two legs through the air and the bounce between them.");
  const target: ReturnType<Reader["prop"]> = reader.prop(prop, { filmSecond: caught, side: "right" });
  if (!target.success) return motionFailure("motion.flight", "reference", prop,
    "a measured right limit of the returning grip", target.errors[0]!.reason);
  const plane: ReturnType<typeof reboundPlane> = reboundPlane(release, reader, releases, aim.surface);
  if (!plane.success) return plane;
  const from: IAutoMovieVector3 = V.add(frame.position, Q.rotateVector(frame.rotation, sphere.centre));
  const to: IAutoMovieVector3 = V.add(target.value.position, Q.rotateVector(target.value.rotation, sphere.centre));

  let contact: Parameters<typeof Air.solveReboundFlight>[5];
  if (from.x !== to.x || from.z !== to.z) {
    let rubbing: number | undefined = sphere.tangentialFriction;
    if (rubbing === undefined && floor) {
      const patch: ReturnType<typeof patchBelow> = patchBelow(floor, plane.value, from, to);
      if (!patch.success) return patch;
      const pair: ReturnType<NonNullable<IFlightBody["friction"]>> | undefined = patch.value ? friction?.(patch.value) : undefined;
      if (pair && !pair.success) return pair;
      rubbing = pair?.value;
    }
    const ratio: ReturnType<NonNullable<IFlightBody["inertia"]>> | undefined = inertia?.();
    if (ratio && !ratio.success) return ratio;
    if (rubbing !== undefined && ratio) contact = { friction: rubbing, gyration: ratio.value };
    // Without a finish the ball can only go straight down and up. The check of
    // the flown path decides whether that still meets the hand.
  }
  const result: ReturnType<typeof Air.solveReboundFlight> = Air.solveReboundFlight(from,
    contact ? to : { ...from, y: to.y }, plane.value + sphere.radius, caught - time, body.restitution, contact);
  if (!result.success) {
    const first = result.errors[0]!;
    const termination = first.termination ?? "infeasible";
    const kind = termination === "infeasible" ? "reach" : "range";
    return motionFailure("motion.flight", kind, prop, first.expected, first.reason, [], {
      termination,
      ...(first.solverWitness !== undefined ? { witness: first.solverWitness } : {}),
    });
  }
  return { success: true, value: {
    caught, position: target.value.position, velocity: result.value.velocity,
    rebound: { time: caught - row.entry, side, grip: grip.frame, floor: plane.value, restitution: body.restitution },
  } };
}

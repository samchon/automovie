import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMovieVector3,
  IAutoMovieMotionPropLaunch as Launch,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import { AutoMoviePhysicsPhysicalAirOperations as Air } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import type { IFlightBody } from "./IFlightBody";
import type { prepareLaunch } from "./prepareLaunch";

/** Bind the released and recaptured registrations before flight replaces the prop reader. */
export function prepareRebound(
  release: Parameters<typeof prepareLaunch>[0],
  reader: Reader,
  { body, sphere }: IFlightBody,
): IAutoMovieResult<{
  caught: number;
  position: IAutoMovieVector3;
  velocity: IAutoMovieVector3;
  rebound: Launch.IRebound;
}, IAutoMovieCompilerFinding, null> {
  const { prop, props, frame, row, time } = release;
  const { aim } = props;
  const caught = aim.type === "rebound" &&
    row.instants.find((item) => item.name === aim.time)?.filmSecond;
  const grip = reader.custody.find(
    (item) => item.prop === prop && item.interval.start === caught,
  );
  const side = grip?.site === "gripRight"
    ? "right"
    : grip?.site === "gripLeft"
      ? "left"
      : undefined;
  if (!side || !caught || !grip || grip.moving)
    return motionFailure("motion.flight", "reference", prop, "a stationary hand registration at the return",
      "The returning grip must have a resolved side, frame and time.");
  if (!sphere || body?.restitution === undefined)
    return motionFailure("motion.flight", "reference", prop, "a spherical body with normal restitution",
      !sphere ? "The rebound has no measured collision sphere." : "The body has no normal restitution.");
  if (body.drag || aim.type !== "rebound" || aim.surface)
    return motionFailure("motion.flight", "service", prop, "a drag-free return over the supporting floor",
      "This surface or drag law requires a different inverse flight.");
  const target = reader.prop(prop, { filmSecond: caught, side: "right" });
  if (!target.success) return motionFailure("motion.flight", "reference", prop,
    "a measured right limit of the returning grip", target.errors[0]!.reason);
  const levels = new Set<number>();
  for (const contact of reader.contacts)
    if (contact.performer === row.performer && contact.start <= time && contact.end >= time &&
        contact.support.kind === "ground") {
      const height = contact.support.frame?.position.y ??
        contact.support.height;
      if (height !== undefined) levels.add(height);
    }
  const [floor] = levels;
  if (levels.size !== 1 || floor === undefined)
    return motionFailure("motion.flight", "reference", prop, "a single supporting plane at release",
      "The rebound has no unambiguous ground height.");
  const from = V.add(
    frame.position,
    Q.rotateVector(frame.rotation, sphere.centre),
  );
  const to = V.add(
    target.value.position,
    Q.rotateVector(target.value.rotation, sphere.centre),
  );
  // A normal push has no tangential impulse. Certify the achieved endpoint
  // against the returning socket after forward contact integration.
  if (Math.hypot(to.x - from.x, to.z - from.z) > Film.FILM_SITE)
    return motionFailure("motion.flight", "reference", prop, "a registered tangential material pair",
      "The rebound moves laterally without a resolved impact finish.");
  const result = Air.solveReboundFlight(
    from,
    { ...from, y: to.y },
    floor + sphere.radius,
    caught - time,
    body.restitution,
  );
  if (!result.success) {
    const first = result.errors[0]!;
    const termination = first.termination ?? "infeasible";
    const kind = termination === "infeasible" ? "reach" : "range";
    return motionFailure(
      "motion.flight",
      kind,
      prop,
      first.expected,
      first.reason,
      [],
      {
        termination,
        ...(first.solverWitness !== undefined ? { witness: first.solverWitness } : {}),
      },
    );
  }
  return {
    success: true,
    value: {
      caught,
      position: target.value.position,
      velocity: result.value.velocity,
      rebound: {
        time: caught - row.entry,
        side,
        grip: grip.frame,
        floor,
        restitution: body.restitution,
      },
    },
  };
}

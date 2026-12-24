import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCrowdAgent as Agent,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerLocated,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionError,
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionMoved as Moved,
  IAutoMovieMotionMovementOutput as Output,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieMotionSpacingAvoiding as Spacing,
} from "@automovie/interface";
import { AutoMoviePhysicsTrajectory as Physics } from "@automovie/physics";

import { rigsOf } from "../../performance/retainedRigs";
import { bindMovement } from "../bindMovement";
import { bindPlacedMovement } from "../bindPlacedMovement";
import { movementFinding } from "../movementFinding";
import { crowdPace } from "./crowdPace";
import { crowdSteer } from "./crowdSteer";

/**
 * Bind one disc per companion set as in 7d7e401303 planAvoidingGroup.
 * Persistent overlap is a knot observation. Only publish the preceding prefix.
 */
export function bindCrowd(
  request: IAutoMovieCompilerRequest, occurrence: IAutoMovieMotionOccurrence,
  spacing: Context.IData<Spacing>, read?: (
    demand?: Reader.IRequest,
  ) => Reader | undefined,
): Output {
  const { start, end, members, pace, flight, latency } = spacing;
  const errors: IAutoMovieCompilerLocated<IAutoMovieMotionError>[] = [];
  function reject(axis: string, value: unknown, reason: string): void {
    errors.push(movementFinding(occurrence, "spacing." + axis, value, reason));
  }
  function finish(value: Moved | null): Output {
    return {
      type: "movement",
      occurrence,
      value: value && !errors.length
        ? { success: true, value }
        : { success: false, value, errors },
    };
  }
  if (!(end > start && start + Physics.STEP > start && end - Physics.STEP < end &&
    Math.ceil((end - start) / Physics.STEP) < 0xffff_ffff))
    reject("end", end, "Provide an increasing interval with representable steering knots.");
  if (!members.length) reject("members", 0, "Provide at least one walker.");
  const ids = new Set<string>();
  for (const [i, { subject, goals }] of members.entries()) {
    if (ids.has(subject))
      reject("members." + i + ".subject", subject, "Name each performer once.");
    ids.add(subject);
    if (
      !goals.length ||
      goals.some(({ x, z }) => !Number.isFinite(Math.hypot(x, z)))
    )
      reject("members." + i + ".goals", goals, "Give at least one finite floor goal.");
  }
  const sets = new Map<string, readonly string[]>();
  for (const [i, set] of (spacing.together ?? []).entries()) {
    if (set.length < 2)
      reject("together." + i, set, "Select two or more members.");
    for (const id of set) {
      if (!ids.has(id) || sets.has(id))
        reject("together." + i, id, "Select a member in only one set.");
      sets.set(id, set);
    }
  }
  if (pace.spread) {
    const { mean, deviation, least } = pace.spread;
    if (
      !(mean > 0 &&
      deviation >= 0 &&
      least >= 0 &&
      least <= 1 &&
      Number.isFinite(mean + deviation))
    )
      reject("pace.spread", pace.spread, "Use a positive mean, nonnegative deviation and least share in [0,1].");
  }
  if (
    latency &&
    latency !== "reaction" &&
    !(latency.spread >= 0 &&
    Number.isFinite(latency.mean + latency.spread))
  )
    reject("latency", latency, "Use a finite mean and nonnegative spread.");
  if (flight && !(flight.speed > 0 && flight.body >= 0 && flight.friction >= 0 &&
      Number.isFinite(flight.speed + flight.body + flight.friction) && Number.isFinite(flight.start ?? start)))
    reject("flight", flight, "Use positive speed, nonnegative contact coefficients and finite onset.");
  for (const [i, obstacle] of (spacing.obstacles ?? []).entries())
    if (
      obstacle.footprint.length < 3 ||
      obstacle.footprint.some(({ x, z }) => !Number.isFinite(Math.hypot(x, z)))
    )
      reject("obstacles." + i + ".footprint", obstacle.subject, "Give a finite polygon on the floor.");
  if (errors.length) return finish(null);

  const reader = read?.({
    performers: [...ids],
    measures: members.map(({ subject }) => ({
      subject,
      names: ["hipHeight", "shoulderHalfWidth", "upperArmRadius"],
    })),
  });
  const entry = reader?.read({ filmSecond: start });
  if (!reader || !entry?.success) {
    reject(
      "members",
      [...ids],
      entry && !entry.success
        ? entry.errors[0]!.reason
        : "Provide a performance with measured walkers at the opening instant.",
    );
    return finish(null);
  }
  const obstacles: Agent.IObstacle[] = [];
  for (const { footprint, motion } of spacing.obstacles ?? []) {
    if (!motion) {
      obstacles.push({ footprint });
      continue;
    }
    const bound = motion.type === "occurrence"
      ? bindPlacedMovement(occurrence, motion, reader).value
      : bindMovement(request, occurrence, {
          type: "entity",
          course: motion,
          start,
          end,
        });
    if (!bound.success) return { type: "movement", occurrence,
      value: { success: false, value: null, errors: bound.errors } };
    const body = "bodies" in bound.value ? bound.value.bodies[0]! : bound.value;
    obstacles.push({
      footprint,
      motion(t) {
        const { position, rotation } = body.root?.(t) ?? body.pose(t).root;
        const forward = Q.rotateVector(rotation, { x: 0, y: 0, z: 1 });
        return { position, yaw: Math.atan2(forward.x, forward.z) / Q.DEG2RAD };
      },
    });
  }
  const rigs = rigsOf(reader);
  const roots = new Map(
    entry.value.performers.map(({ id, root }) => [id, root]),
  );
  const widths = new Map<string, number>();
  for (const id of ids) {
    const measurements = rigs?.get(id)?.measures;
    const radius = (measurements?.get("shoulderHalfWidth") ??
      NaN) +
      (measurements?.get("upperArmRadius") ??
      NaN);
    if (!roots.has(id) || !(radius > 0 && Number.isFinite(radius)))
      reject("members", id, "Each walker needs a starting frame and shoulder breadth.");
    widths.set(id, radius);
  }
  if (errors.length) return finish(null);
  const leaders = members.filter(
    ({ subject }) => (sets.get(subject)?.[0] ?? subject) === subject,
  );
  const slots = new Map<string, number>();
  const agents: Agent[] = [];
  for (const { subject, goals } of leaders) {
    const set = sets.get(subject) ?? [subject];
    const at = V.scale(
      set.reduce((sum, id) => V.add(sum, roots.get(id)!.position), V.create()),
      1 / set.length,
    );
    let radius: number = 0;
    for (const [i, id] of set.entries()) {
      slots.set(id, agents.length);
      const { x, z } = roots.get(id)!.position;
      radius =
        Math.max(radius, Math.hypot(x - at.x, z - at.z) + widths.get(id)!);
      for (let j = 0; j < i; ++j) {
        const other = set[j]!;
        const p = roots.get(other)!.position;
        if (
          widths.get(id)! + widths.get(other)! - Math.hypot(p.x - x, p.z - z) >
          Film.FILM_REFINEMENT
        )
          reject("together", other, id + " and " + other + " overlap at the start.");
      }
    }
    const shift = V.subtract(at, roots.get(subject)!.position);
    const law = crowdPace(spacing, subject, rigs!.get(subject)!);
    if (!(law.speed > 0 && Number.isFinite(law.speed + radius) && Number.isFinite(law.start) &&
        law.herding! >= 0 && law.herding! <= 1))
      reject("pace", subject, "Give a positive finite speed, finite departure and herding in [0,1].");
    agents.push({
      at,
      goal: goals.map((p) => V.add(p, shift)),
      radius,
      ...law,
    });
  }
  if (errors.length) return finish(null);
  const pass = crowdSteer({ agents, obstacles, start, end, panic: flight });
  for (const { agent, other, depth, time } of pass.contacts) {
    const id = other.kind === "agent"
      ? leaders[other.index]!.subject
      : spacing.obstacles![other.index]!.subject;
    reject(
      "members",
      id,
      leaders[agent]!.subject + " and " + id + " overlap by " + depth + " m from " + time + " s.",
    );
  }
  if (pass.overlapPrefixEnd === null) return finish(null);
  const stop = pass.overlapPrefixEnd ?? end;
  return finish({ bodies: members.map(({ subject }): Moved.IBody => {
    const slot = slots.get(subject)!;
    const { at, arrival } = pass.trajectories[slot]!;
    const entry = roots.get(subject)!;
    const offset = V.subtract(entry.position, agents[slot]!.at);
    function root(t: number): Frame {
      const { position, velocity } = at(Math.max(start, Math.min(stop, t)));
      const angle = Math.atan2(velocity.x, velocity.z) / 2;
      return { position: { x: position.x + offset.x, y: entry.position.y, z: position.z + offset.z },
        rotation: velocity.x || velocity.z ? Q.create(0, Math.sin(angle), 0, Math.cos(angle)) : Q.copy(entry.rotation) };
    }
    return { start, end: stop, root, frame: () => null, rate: () => null, cycles: [],
      pose: (t) => ({ root: root(t), links: {}, travels: {} }),
      instants: arrival !== null && arrival <= stop ? [{ name: "arrival", time: arrival }] : [] };
  }) });
}

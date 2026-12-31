import type { IAutoMovieResolvedPose } from "@automovie/interface";
import { AutoMoviePhysicsClearance } from "@automovie/physics";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { keyedAt } from "../joint-keeping/keyedAt";
import { statedUntil } from "../joint-keeping/statedUntil";
import type { ITimed } from "../leg-solving/ITimed";
import { boundDifference } from "../motion-measuring/boundDifference";
import { statementInterval } from "../schedule-setting/statementInterval";
import { approachOf } from "./approachOf";
import { wishedValue } from "./wishedValue";
import { wishesAt } from "./wishesAt";

/**
 * An overlapping start can project to the far side of a solid, across the
 * path to the next stated posture. In that case bracket an entry on the
 * approach itself. The pose solver still checks every constraint there and
 * the movement still needs its own clearance check between the two poses.
 */
export function clearEntry(
  timed: ITimed,
  second: number,
  request: AutoMovieKinematicsPoseSolve.IProps,
  solved: IAutoMovieResolvedPose,
): IAutoMovieResolvedPose | null {
  const { part, solids, near } = request;
  if (solids === null || part.unknowns.length !== 1 || part.statements.length !== 1 ||
    request.masses.length > 0 || request.rates !== null) return null;
  const index: number = part.statements[0]!;
  const { statement } = request.staging.statements[index]!;
  if (statement.type !== "goal" || statement.when.type !== "moment" ||
    statement.aim.type !== "measure" || statement.aim.measure.type !== "clearance" ||
    statement.aim.within.most !== undefined || typeof statement.aim.within.least !== "number") return null;
  const { body, root, coordinates } = part.unknowns[0]!;
  const { staging, reads, schedule: { seconds } } = timed;
  if (root || seconds[staging.bodies[body]!.from] !== second) return null;
  const start = near.bodies.find((one) => one.body === body);
  const placed = solved.bodies.find((one) => one.body === body);
  if (
    !start ||
    !placed ||
    coordinates.every((i) => start.values[i] === placed.values[i])
  )
    return null;

  // Require a common destination for the whole chain. A key, base or
  // independent approach has its own timing and cannot be replaced here.
  const written = statedUntil(timed, second);
  const here = wishesAt(staging, seconds, second);
  const change = new Float64Array(start.values.length);
  let finish: number | undefined;
  let opposed: boolean = false;
  for (const i of coordinates) {
    if (
      written(body, i) ||
      here.value(body, i) !== null
    )
      return null;
    let next: number = Infinity;
    let value: number | null = null;
    for (const number of reads.bodies[body]!.coordinates[i]!) {
      const wish = staging.statements[number]!;
      const approach = approachOf(wish);
      if (approach === null || approach.from === null || seconds[approach.from] !== second ||
        approach.own.length > 0) continue;
      const at: number = statementInterval(staging, seconds, number).start;
      if (at <= second || at > next) continue;
      const target = wishedValue([wish], (one) => keyedAt(one, seconds, at), body, i);
      if (target === null) continue;
      if (at === next && value !== target) return null;
      next = at;
      value = target;
    }
    if (value === null || (finish !== undefined &&
      next !== finish))
      return null;
    finish = next;
    change[i] = value - start.values[i]!;
    if (change[i]! * (placed.values[i]! - start.values[i]!) < 0) opposed = true;
  }
  if (!opposed) return null;

  const pairs = solids.pairs.flatMap((one) =>
    one.statement === index ? [one.pair] : [],
  );
  if (pairs.length === 0) return null;
  const places = new Float64Array(7 * solids.bodies.links.length);
  const place = (pose: IAutoMovieResolvedPose.IBody): boolean => {
    const swept = timed.passes.sweepTree({
      rig: staging.bodies[pose.body]!.rig,
      pose,
      want: {},
    });
    if (!swept.success || swept.warnings?.length) return false;
    places.set(swept.value.frames, 7 * solids.first[pose.body]!);
    return true;
  };
  for (const [other, offset] of solids.first.entries()) {
    if (offset < 0 || other === body) continue;
    const pose = near.bodies.find((one) => one.body === other);
    if (!pose || !place(pose)) return null;
  }
  if (solids.first[body]! < 0) return null;
  const read = AutoMoviePhysicsClearance.prepare({
    bodies: solids.bodies,
    pairs,
  });
  const along = (share: number): IAutoMovieResolvedPose.IBody => ({
    ...start,
    values: start.values.map((value, i) => value + share * change[i]!),
  });
  const gap = (pose: IAutoMovieResolvedPose.IBody, side: "near" | "far"): number | null => {
    if (!place(pose)) return null;
    const found = read(places);
    if (
      !found.success ||
      found.warnings?.length ||
      found.value.some((one) => !one.exact)
    )
      return null;
    return found.value.reduce(
      (least, one) => Math.min(least, one[side]),
      Infinity,
    );
  };
  const { least } = statement.aim.within;
  const initial = gap(start, "far");
  if (initial === null || initial >= least) return null;
  const required: number = boundDifference(least, -solids.slack, 0, true);
  let entry = along(1);
  let distance = gap(entry, "near");
  if (distance === null || distance < required) return null;
  let low: number = 0;
  let high: number = 1;
  for (
    let i = 0;
    i < request.rounds &&
      distance - required > staging.staging.tolerance.distance;
    ++i
  ) {
    const mid: number = (low + high) / 2;
    const trial = along(mid);
    const measured = gap(trial, "near");
    if (measured === null) return null;
    if (measured < required) low = mid;
    else {
      high = mid;
      entry = trial;
      distance = measured;
    }
  }
  return { bodies: near.bodies.map((one) => one === start ? entry : one) };
}

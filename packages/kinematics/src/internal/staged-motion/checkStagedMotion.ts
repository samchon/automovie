import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { ReportDamage } from "./ReportDamage";
import { checkCurve } from "./checkCurve";
import { checkFrame } from "./checkFrame";
import { checkOrders } from "./checkOrders";
import { checkPlacements } from "./checkPlacements";
import { checkRigNumbers } from "./checkRigNumbers";
import { pointsAt } from "./pointsAt";
import { stagedFinding } from "./stagedFinding";

/**
 * Walk a motion once and note every place whose number or length does not fit.
 *
 * The findings stand in the order of the motion. A rule that needs a member that
 * another rule has refused is left out, so one fault gives one finding.
 *
 * @reference [animgraph](https://github.com/animgraph/animgraph): whole-graph validation of stored motion before playback.
 */
export function checkStagedMotion(
  motion: IAutoMovieStagedMotion,
): IAutoMovieStagingResult<IAutoMovieStagedMotion> {
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  const report: ReportDamage = (
    segments,
    found,
    expected,
    kind = "damaged",
  ) => {
    if (kind === "undecided") {
      errors.push(
        stagedFinding(PRODUCER, {
          kind,
          segments: [...segments],
          value: found,
          expected,
          reason: "The quaternion length could not be bounded over this piece.",
          fix: "Supply shorter pieces with known rotations.",
        }),
      );
      return;
    }
    errors.push(stagedFinding(PRODUCER, {
      kind: "damaged", segments: [...segments], value: found, expected,
      reason: `The motion states ${found === null ? "nothing" : String(found)} there, so it was cut or changed after it was written.`,
      fix: "Compile the staging again, or load an undamaged file.",
    }));
  };
  const { start, end } = motion.interval;
  if (start <= end) walk(motion, report);
  else report(["interval", "end"], end, `A second from ${start} on`);
  return errors.length
    ? { success: false, value: null, errors }
    : { success: true, value: motion };
}

const PRODUCER: string = "AutoMovieKinematicsMotionChecking.check";

function walk(motion: IAutoMovieStagedMotion, report: ReportDamage): void {
  const { start, end } = motion.interval;
  const curve = (
    segments: readonly (string | number)[],
    value: number,
    kind: "scalar" | "place",
  ): void => {
    if (
      value !== -1 &&
      (!pointsAt(value, motion.curves.length) ||
      motion.curves[value]!.kind !== kind)
    )
      report(segments, value, `-1 or the number of a curve of the kind ${kind}, of ${motion.curves.length} curves`);
  };
  const curvePath: (string | number)[] = ["curves", 0];
  motion.curves.forEach((one, index) => {
    curvePath[1] = index;
    checkCurve(one, curvePath, report);
  });
  let broken: boolean = false;
  const watched: ReportDamage = (...found) => {
    broken = true;
    report(...found);
  };
  const ids: Set<string> = new Set();
  motion.bodies.forEach((body, index) => {
    if (ids.has(body.id))
      report(["bodies", index, "id"], body.id, "An id that no body before it has");
    ids.add(body.id);
    checkRigNumbers(body.rig, ["bodies", index, "rig"], watched);
    checkPlacements(motion, index, watched);
  });
  if (!broken) checkOrders(motion, report);
  const path: (string | number)[] = ["relations", 0, "a"];
  motion.relations.forEach((relation, index) => {
    path[1] = index;
    const inside: boolean = relation.interval.start >= start && relation.interval.start <= relation.interval.end && relation.interval.end <= end;
    if (!inside)
      report(["relations", index, "interval"], relation.interval.start, `An interval inside ${start} to ${end} s`);
    path[2] = "a";
    checkFrame(motion, relation.a, path, report);
    path[2] = "b";
    checkFrame(motion, relation.b, path, report);
    path[2] = "lead";
    curve(path, relation.lead, "scalar");
  });
  let reached: number = start;
  motion.events.forEach((event, index) => {
    if (event.second >= reached && event.second <= end) reached = event.second;
    else report(["events", index, "second"], event.second, `A second from ${reached} to ${end}`);
    event.bodies.forEach((body, at) => {
      if (!pointsAt(body, motion.bodies.length))
        report(["events", index, "bodies", at], body, `The number of one of ${motion.bodies.length} bodies`);
    });
    if (
      event.relation !== -1 && !pointsAt(event.relation, motion.relations.length)
    )
      report(["events", index, "relation"], event.relation, `-1 or the number of one of ${motion.relations.length} relations`);
  });
  motion.instants.forEach((instant, index) => {
    if (
      instant.second === null || (instant.second >= start && instant.second <= end)
    )
      return;
    report(
      ["instants", index, "second"],
      instant.second,
      `Nothing, or a second from ${start} to ${end}`,
    );
  });
  motion.groups?.forEach(({ interval }, index) => {
    if (
      interval.start >= start && interval.start <= interval.end && interval.end <= end
    )
      return;
    report(["groups", index, "interval"], interval.start, `An interval inside ${start} to ${end} s`);
  });
}

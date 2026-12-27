import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { ReportDamage } from "./ReportDamage";
import { checkAttitude } from "./checkAttitude";
import { checkLoose } from "./checkLoose";
import { findBreak } from "./findBreak";
import { pointsAt } from "./pointsAt";

/** Test when a body exists, that its curves exist, and that something places it and its loose parts all that time. */
export function checkPlacements(
  motion: IAutoMovieStagedMotion,
  number: number,
  report: ReportDamage,
): void {
  const body: IAutoMovieStagedBody = motion.bodies[number]!;
  const path: readonly (string | number)[] = ["bodies", number];
  const { start, end } = motion.interval;
  const curve = (
    segments: readonly (string | number)[],
    value: number,
    kind: "scalar" | "place" | "attitude",
    none: boolean,
  ): void => {
    if (none && value === -1) return;
    if (
      !pointsAt(value, motion.curves.length) ||
      motion.curves[value]!.kind !== kind
    )
      report([...path, ...segments], value, `${none ? "-1 or the" : "The"} number of a curve of the kind ${kind}, of ${motion.curves.length} curves`);
  };

  let reached: number = start;
  const broken: number = body.exists.findIndex((one) => {
    const right: boolean = one.start >= reached && one.end <= end && (one.start < one.end || (start === end && one.start === one.end));
    reached = one.end;
    return !right;
  });
  if (broken >= 0)
    report([...path, "exists", broken], body.exists[broken]!.start, `An interval inside ${start} to ${end} s and behind the one before it`);

  const count: number = body.rig.coordinates.length;
  if (body.coordinates.length !== count)
    report([...path, "coordinates"], body.coordinates.length, `${count} numbers, one for each coordinate`);
  else body.coordinates.forEach((value, index) => curve(["coordinates", index], value, "scalar", true));
  if (body.still.length !== count)
    report([...path, "still"], body.still.length, `${count} numbers, one for each coordinate`);

  if (body.start) {
    const { values, root: { rotation: { x, y, z, w } } } = body.start;
    if (values.length !== count)
      report([...path, "start", "values"], values.length, `${count} numbers, one for each coordinate`);
    const length = Math.sqrt(x * x + y * y + z * z + w * w);
    const unit = Math.abs(length - 1) <= checkAttitude.UNIT;
    if (!unit)
      report([...path, "start", "root", "rotation"], length, `A quaternion of length 1 within ${checkAttitude.UNIT}`);
  }

  if (broken < 0) {
    const gap: number = findBreak(
      body.placements.map((one) => one.interval),
      body.exists,
    );
    if (gap >= 0)
      report([...path, "placements", gap], body.placements[gap]?.interval.start ?? null, "Placements that follow each other without a gap over the time in which the body exists");
  }
  body.placements.forEach((placement, index) => {
    const at: readonly (string | number)[] = ["placements", index];
    curve([...at, "place"], placement.place, "place", false);
    curve([...at, "attitude"], placement.attitude, "attitude", false);
    if (placement.type === "free") return;
    const within = (one: IAutoMovieMotionInterval): boolean =>
      one.start <= placement.interval.start && one.end >= placement.interval.end;
    if (!pointsAt(placement.relation, motion.relations.length))
      report([...path, ...at, "relation"], placement.relation, `The number of one of ${motion.relations.length} relations`);
    else if (!within(motion.relations[placement.relation]!.interval))
      report([...path, ...at, "relation"], placement.relation, `A relation that holds from ${placement.interval.start} to ${placement.interval.end} s`);
    if (
      placement.body === number || !pointsAt(placement.body, motion.bodies.length)
    )
      return report([...path, ...at, "body"], placement.body, `The number of another one of ${motion.bodies.length} bodies`);
    const holder: IAutoMovieStagedBody = motion.bodies[placement.body]!;
    if (!pointsAt(placement.link, holder.rig.links.length))
      report([...path, ...at, "link"], placement.link, `The number of one of ${holder.rig.links.length} links`);
    if (!holder.exists.some(within))
      report([...path, ...at, "body"], placement.body, `A body that exists from ${placement.interval.start} to ${placement.interval.end} s`);
  });
  const { length: links } = body.rig.links;
  const off: Set<number> = new Set();
  body.parted?.forEach(({ link, interval, place, attitude }, index) => {
    const at: readonly (string | number)[] = ["parted", index];
    curve([...at, "place"], place, "place", false);
    curve([...at, "attitude"], attitude, "attitude", false);
    if (!pointsAt(link - 1, links - 1) || off.has(link))
      report([...path, ...at, "link"], link, `The number of one of ${links} links that is not the root and came off once`);
    off.add(link);
    if (!body.placements.some((one) => one.interval.start === interval.start))
      report([...path, ...at, "interval", "start"], interval.start, "The second at which a placement begins");
    if (broken < 0 && body.exists.at(-1)?.end !== interval.end)
      report([...path, ...at, "interval", "end"], interval.end, "The second at which the body ceases to exist");
  });
  checkLoose(motion, number, broken < 0, report);
  if (body.opened?.length) {
    // Openings are permanent, even across a gap in the life of the body.
    const opened = new Set<number>();
    let life = 0;
    let previous = start;
    for (const [index, { coupling, second }] of body.opened.entries()) {
      const at = [...path, "opened", index];
      if (!pointsAt(coupling, body.rig.couplings.length) ||
        body.rig.couplings[coupling]!.type !== "loop" || opened.has(coupling))
        report([...at, "coupling"], coupling, "The number of a closed loop that has not opened before");
      else opened.add(coupling);
      if (broken >= 0) continue;
      let next = life;
      while (next < body.exists.length && body.exists[next]!.end < second)
        ++next;
      const span = body.exists[next];
      if (
        span &&
        second >= previous &&
        second >= span.start &&
        second <= span.end
      ) {
        previous = second;
        life = next;
      } else report([...at, "second"], second, `A second from ${previous} on when the body exists`);
    }
  }
}

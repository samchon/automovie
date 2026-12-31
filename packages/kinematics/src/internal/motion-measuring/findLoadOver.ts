import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieStagedRelation,
} from "@automovie/interface";

import type { AutoMovieKinematicsLoadReading } from "../../services/AutoMovieKinematicsLoadReading";
import { frameBodies } from "../solve-order/frameBodies";
import type { IBearing } from "./IBearing";
import type { ILoadSearch } from "./ILoadSearch";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import { createContext } from "./createContext";
import { cutBodies } from "./cutBodies";
import { findUnproved } from "./findUnproved";
import { hasStandingLoads } from "./hasStandingLoads";
import { listHolderCuts } from "./listHolderCuts";
import { nameStatement } from "./nameStatement";
import { prepareBearingMeasure } from "./prepareBearingMeasure";
import { seenSeconds } from "./seenSeconds";

/**
 * Find the first second at which the force of a relation is greater than a bound.
 *
 * Read both sides of interior cuts in time order, the midpoint of each span and all drawn
 * pictures. Narrow a crossing until the time tolerance or consecutive representable seconds.
 * Then bound the force between these readings, and tell from which second on no bound proves it.
 */
export function findLoadOver(
  props: AutoMovieKinematicsLoadReading.IOverProps,
  search?: ILoadSearch,
): AutoMovieKinematicsLoadReading.IOver {
  const { staging, motion, relation: number, most } = props;
  const relation: IAutoMovieStagedRelation | undefined = motion.relations[number];
  if (relation === undefined)
    return { second: null, missing: `relation ${number} in the motion` };
  const start: number = Math.max(props.interval.start, relation.interval.start);
  const end: number = Math.min(props.interval.end, relation.interval.end);
  if (start >= end) return { second: null, missing: null };
  const held = search?.standing?.get(number);
  if (held && held.start <= start && end <= held.end)
    return { second: held.size > most ? start : null, missing: null };
  const context: IMeasureContext = search?.context ?? createContext(props, null);
  if (search) search.context = context;
  const statement: number = context.statementAt(relation.statement);
  const resolved = staging.statements[statement];
  if (resolved?.statement.type !== "relation" || resolved.frames.length < 2)
    return { second: null, missing: `staging relation ${nameStatement(relation.statement)}` };

  // Precompute the non-fixed body sets of both frames once outside the scan & bisection loops.
  const [aBodies, bBodies]: readonly [readonly number[], readonly number[]] = [
    frameBodies(resolved.frames[0]!).filter((body) => !staging.bodies[body]!.fixed),
    frameBodies(resolved.frames[1]!).filter((body) => !staging.bodies[body]!.fixed),
  ];
  const distance: number = staging.staging.tolerance.distance;
  const measure = search?.measure ?? prepareBearingMeasure(context);
  if (search) search.measure = measure;
  const sides: readonly (readonly [own: readonly number[], other: readonly number[]])[] = [
    [bBodies, aBodies],
    [aBodies, bBodies],
  ];
  const sizeAt = (second: number, side: AutoMovieCompilerSide): number | string => {
    let missing: string | null = null;
    for (const [own, other] of sides) {
      if (own.length === 0) continue;
      const found: IBearing | IMeasureOpen = measure.bearing(
        own,
        second,
        side,
        distance,
      );
      if ("type" in found) {
        missing ??= found.missing;
        continue;
      }
      const contactIndex: number = found.contacts.findIndex(
        ({ relation: rel }) => rel === statement,
      );
      if (contactIndex < 0) {
        if (!other.some((body) => found.bodies.includes(body))) return 0;
        continue;
      }
      if (!found.loads)
        return `contacts that can bear what relation ${nameStatement(resolved.address)} holds`;
      return AutoMovieGeometryVector3.length(
        found.loads[contactIndex]!.force,
      );
    }
    return missing ?? `force of relation ${nameStatement(resolved.address)}`;
  };
  let below: number = start;
  const check = (
    second: number,
    side: AutoMovieCompilerSide,
  ): AutoMovieKinematicsLoadReading.IOver | null => {
    const size = sizeAt(second, side);
    if (typeof size === "string") return { second: null, missing: size };
    if (size <= most) {
      below = second;
      return null;
    }
    let above: number = second;
    while (above - below > staging.staging.tolerance.time) {
      const middle: number = below + (above - below) / 2;
      if (middle <= below || middle >= above) break;
      const between: number | string = sizeAt(middle, "right");
      if (typeof between === "string") return { second: null, missing: between };
      if (between > most) above = middle;
      else below = middle;
    }
    return { second: above, missing: null, ...openUntil(below) };
  };
  /** Whether a bound on the whole load proves over a span that the relation bears no more than asked. */
  const isBounded = (from: number, to: number): boolean => {
    for (const [own, other] of sides) {
      if (own.length === 0) continue;
      const found = measure.boundForce(own, from, to);
      if (!found) continue;
      // Contacts that share a load can also push against each other, so the whole only bounds one that is alone.
      if (found.relations.includes(statement))
        return found.relations.length === 1 && found.most <= most;
      if (!other.some((body) => found.bodies.includes(body))) return true;
    }
    return false;
  };
  /** The time before a second from which the force is known by readings alone, or nothing where it is proved. */
  const openUntil = (limit: number): Pick<AutoMovieKinematicsLoadReading.IOver, "unproved"> => {
    if (limit <= start) return {};
    const span: IAutoMovieMotionInterval = { start, end: limit };
    const open: number | null = findUnproved(
      span,
      [...cuts, ...listHolderCuts(context, span)],
      staging.staging.tolerance.time / 64,
      isBounded,
    );
    return open === null ? {} : { unproved: { start: open, end: limit } };
  };
  // A force proved constant over the question cannot cross after the start.
  if (hasStandingLoads(context, { start, end })) {
    const size = sizeAt(start, "right");
    if (typeof size === "string") return { second: null, missing: size };
    if (search) {
      search.standing ??= new Map();
      search.standing.set(number, { start, end, size });
    }
    return { second: size > most ? start : null, missing: null };
  }
  const cuts: ReadonlySet<number> = new Set(
    cutBodies(motion, [relation.a, relation.b].flatMap(frameBodies), { start, end }, context.influences, context.eventCuts),
  );
  for (const second of seenSeconds({ start, end }, cuts)) {
    if (second > start && (second === end || cuts.has(second))) {
      const left = check(second, "left");
      if (left !== null) return left;
    }
    if (second < end) {
      const right = check(second, "right");
      if (right !== null) return right;
    }
  }
  return { second: null, missing: null, ...openUntil(end) };
}

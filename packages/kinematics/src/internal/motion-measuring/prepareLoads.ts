import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { frameBodies } from "../solve-order/frameBodies";
import type { IBearing } from "./IBearing";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import { nameStatement } from "./nameStatement";
import { prepareBearingMeasure } from "./prepareBearingMeasure";

/**
 * Prepare to read what relations bear at one second.
 *
 * The bodies of the second frame are asked first, with all that they carry, and then those of the
 * first one, on which the load acts the other way round. A relation that is no contact of them
 * bears nothing.
 *
 * @returns Gives the force on the second frame of a statement in world axes, where it acts and its
 *   moment about that place, `null` for none, or why nobody knows it.
 */
export function prepareLoads(
  context: IMeasureContext,
  second: number,
  side: AutoMovieCompilerSide,
  measure?: ReturnType<typeof prepareBearingMeasure>,
): (
  statement: number,
) => AutoMovieKinematicsMassSupport.ILoad | IMeasureOpen | null {
  const { distance } = context.staging.staging.tolerance;
  const { bodies: stagedBodies, statements } = context.staging;
  // The relations of one body share the answer of its contacts.
  // Single-body lookups avoid joining keys into strings; each bearing builds a
  // lazy relation-to-index map so repeated statement lookups stay O(1).
  const singleKnown: Map<number, IBearingEntry | IMeasureOpen> = new Map();
  const multiKnown: Map<string, IBearingEntry | IMeasureOpen> = new Map();
  let activeMeasure: ReturnType<typeof prepareBearingMeasure> | undefined = measure;
  const bear = (bodies: readonly number[]): IBearingEntry | IMeasureOpen => {
    if (bodies.length === 1) {
      const body: number = bodies[0]!;
      const cached: IBearingEntry | IMeasureOpen | undefined = singleKnown.get(body);
      if (cached !== undefined) return cached;
      activeMeasure ??= prepareBearingMeasure(context);
      const found: IBearing | IMeasureOpen = activeMeasure.bearing(
        bodies,
        second,
        side,
        distance,
      );
      const entry: IBearingEntry | IMeasureOpen = "type" in found
        ? found
        : { bearing: found, byRelation: null, bodySet: null };
      singleKnown.set(body, entry);
      return entry;
    }
    const key: string = bodies.join();
    const cached: IBearingEntry | IMeasureOpen | undefined = multiKnown.get(key);
    if (cached !== undefined) return cached;
    activeMeasure ??= prepareBearingMeasure(context);
    const found: IBearing | IMeasureOpen = activeMeasure.bearing(
      bodies,
      second,
      side,
      distance,
    );
    const entry: IBearingEntry | IMeasureOpen = "type" in found
      ? found
      : { bearing: found, byRelation: null, bodySet: null };
    multiKnown.set(key, entry);
    return entry;
  };
  const unfixedOf = (frame: IAutoMovieResolvedFrame): readonly number[] => {
    const raw: readonly number[] = frameBodies(frame);
    if (raw.length === 0) return EMPTY_BODIES;
    if (raw.length === 1) {
      const only: number = raw[0]!;
      return stagedBodies[only]!.fixed ? EMPTY_BODIES : raw;
    }
    const kept: number[] = [];
    for (let i: number = 0; i < raw.length; ++i) {
      const body: number = raw[i]!;
      if (!stagedBodies[body]!.fixed) kept.push(body);
    }
    return kept;
  };
  return (statement) => {
    const { address, frames }: IAutoMovieResolvedStatement = statements[statement]!;
    const a: readonly number[] = unfixedOf(frames[0]!);
    const b: readonly number[] = unfixedOf(frames[1]!);
    let missing: IMeasureOpen | null = null;
    for (let pass: number = 0; pass < 2; ++pass) {
      const own: readonly number[] = pass === 0 ? b : a;
      if (own.length === 0) continue;
      const other: readonly number[] = pass === 0 ? a : b;
      const sign: number = pass === 0 ? 1 : -1;
      const entry: IBearingEntry | IMeasureOpen = bear(own);
      if ("type" in entry) {
        missing ??= entry;
        continue;
      }
      const found: IBearing = entry.bearing;
      const number: number | undefined = relationIndex(entry, statement);
      if (number === undefined) {
        // One that carries the other side cannot tell what passes between them.
        if (!containsAny(entry, other)) return null;
        continue;
      }
      if (!found.loads)
        return {
          type: "open",
          missing: `contacts that can bear what relation ${nameStatement(address)} holds`,
          halve: false,
        };
      const { force, moment, point } = found.loads[number]!;
      return {
        force: AutoMovieGeometryVector3.scale(force, sign),
        moment: AutoMovieGeometryVector3.scale(moment, sign),
        point,
      };
    }
    return missing ?? {
      type: "open",
      missing: `force of relation ${nameStatement(address)}`,
      halve: false,
    };
  };
}

/** Shared empty body list for fixed-only or world frames. */
const EMPTY_BODIES: readonly number[] = [];

/** Cached bearing answer with lazy O(1) relation and body membership indexes. */
interface IBearingEntry {
  readonly bearing: IBearing;
  byRelation: Map<number, number> | null;
  bodySet: Set<number> | null;
}

/** Locate the first contact index matching `statement` in O(1) amortized time. */
function relationIndex(
  entry: IBearingEntry,
  statement: number,
): number | undefined {
  let index: Map<number, number> | null = entry.byRelation;
  if (index === null) {
    index = new Map();
    const { contacts } = entry.bearing;
    for (let i: number = 0; i < contacts.length; ++i) {
      const relation: number = contacts[i]!.relation;
      if (!index.has(relation)) index.set(relation, i);
    }
    entry.byRelation = index;
  }
  return index.get(statement);
}

/** Whether any body in `other` is included in `entry.bearing.bodies`. */
function containsAny(
  entry: IBearingEntry,
  other: readonly number[],
): boolean {
  if (other.length === 0) return false;
  const { bodies } = entry.bearing;
  if (bodies.length <= 4) {
    for (let i: number = 0; i < other.length; ++i)
      if (bodies.includes(other[i]!)) return true;
    return false;
  }
  let set: Set<number> | null = entry.bodySet;
  if (set === null) {
    set = new Set(bodies);
    entry.bodySet = set;
  }
  for (let i: number = 0; i < other.length; ++i)
    if (set.has(other[i]!)) return true;
  return false;
}

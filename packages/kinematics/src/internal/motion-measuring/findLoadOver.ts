import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedRelation,
} from "@automovie/interface";

import type { AutoMovieKinematicsLoadReading } from "../../services/AutoMovieKinematicsLoadReading";
import { frameBodies } from "../solve-order/frameBodies";
import type { IBearing } from "./IBearing";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import { createContext } from "./createContext";
import { cutBodies } from "./cutBodies";
import { hasStandingLoads } from "./hasStandingLoads";
import { nameStatement } from "./nameStatement";
import { prepareBearingMeasure } from "./prepareBearingMeasure";
import { sameAddress } from "./sameAddress";
import { seenSeconds } from "./seenSeconds";

/**
 * Find the first second at which the force of a relation is greater than a bound.
 *
 * Read both sides of interior cuts in time order, the midpoint of each span and all drawn
 * pictures. Narrow a crossing until the time tolerance or consecutive representable seconds.
 */
export function findLoadOver(
  props: AutoMovieKinematicsLoadReading.IOverProps,
): AutoMovieKinematicsLoadReading.IOver {
  const { staging, motion, relation: number, most } = props;
  const relation: IAutoMovieStagedRelation | undefined = motion.relations[number];
  if (relation === undefined)
    return { second: null, missing: `relation ${number} in the motion` };
  const start: number = Math.max(props.interval.start, relation.interval.start);
  const end: number = Math.min(props.interval.end, relation.interval.end);
  if (!(start < end)) return { second: null, missing: null };
  const statement: number = staging.statements.findIndex(({ address }) =>
    sameAddress(address, relation.statement),
  );
  const resolved = staging.statements[statement];
  if (resolved?.statement.type !== "relation" || resolved.frames.length < 2)
    return { second: null, missing: `staging relation ${nameStatement(relation.statement)}` };

  // Precompute the non-fixed body sets of both frames once outside the scan & bisection loops.
  const context: IMeasureContext = createContext(props, null);
  const [aBodies, bBodies]: readonly [readonly number[], readonly number[]] = [
    frameBodies(resolved.frames[0]!).filter((body) => !staging.bodies[body]!.fixed),
    frameBodies(resolved.frames[1]!).filter((body) => !staging.bodies[body]!.fixed),
  ];
  const distance: number = staging.staging.tolerance.distance;
  const measure = prepareBearingMeasure(context);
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
        true,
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
      if (!found.support.loads)
        return `contacts that can bear what relation ${nameStatement(resolved.address)} holds`;
      return AutoMovieGeometryVector3.length(
        found.support.loads[contactIndex]!.force,
      );
    }
    return missing ?? `force of relation ${nameStatement(resolved.address)}`;
  };
  const cuts: ReadonlySet<number> = new Set(
    cutBodies(motion, [relation.a, relation.b].flatMap(frameBodies), { start, end }),
  );
  const fixed: number | string | null = hasStandingLoads(context, { start, end })
    ? sizeAt(start, "right") : null;
  let below: number = start;
  const check = (
    second: number,
    side: AutoMovieCompilerSide,
  ): AutoMovieKinematicsLoadReading.IOver | null => {
    const size: number | string = fixed ?? sizeAt(second, side);
    if (typeof size === "string") return { second: null, missing: size };
    if (size <= most) {
      below = second;
      return null;
    }
    let above: number = second;
    while (above - below > staging.staging.tolerance.time) {
      const middle: number = below + (above - below) / 2;
      if (!(below < middle && middle < above)) break;
      const between: number | string = sizeAt(middle, "right");
      if (typeof between === "string") return { second: null, missing: between };
      if (between > most) above = middle;
      else below = middle;
    }
    return { second: above, missing: null };
  };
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
  return { second: null, missing: null };
}

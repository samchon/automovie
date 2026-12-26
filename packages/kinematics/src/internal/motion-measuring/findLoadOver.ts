import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieStagedRelation } from "@automovie/interface";

import type { AutoMovieKinematicsLoadReading } from "../../services/AutoMovieKinematicsLoadReading";
import { frameBodies } from "../solve-order/frameBodies";
import type { IBearing } from "./IBearing";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import { createContext } from "./createContext";
import { cutBodies } from "./cutBodies";
import { nameStatement } from "./nameStatement";
import { prepareBearingMeasure } from "./prepareBearingMeasure";
import { sameAddress } from "./sameAddress";
import { seenSeconds } from "./seenSeconds";

/**
 * Find the first second at which the force of a relation is greater than a bound.
 *
 * It is read at the knots of the bodies, in the middle between two and at every step of the
 * pictures. Between the last second below the bound and the first one above it the interval
 * is halved to the tolerance of time.
 */
export function findLoadOver(
  props: AutoMovieKinematicsLoadReading.IOverProps,
): AutoMovieKinematicsLoadReading.IOver {
  const { staging, motion, relation: number, most } = props;
  const context: IMeasureContext = createContext(props, null);
  const relation: IAutoMovieStagedRelation = motion.relations[number]!;
  const statement: number = staging.statements.findIndex(({ address }) =>
    sameAddress(address, relation.statement),
  );
  const start: number = Math.max(props.interval.start, relation.interval.start);
  const end: number = Math.min(props.interval.end, relation.interval.end);
  if (!(start < end)) return { second: null, missing: null };

  // Precompute the non-fixed body sets of both frames once outside the scan & bisection loops.
  const resolved = staging.statements[statement]!;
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
  const sizeAt = (second: number): number | string => {
    const side = second < end ? "right" : "left";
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
  let below: number = start;
  for (const second of seenSeconds(
    { start, end },
    cutBodies(motion, [relation.a, relation.b].flatMap(frameBodies), { start, end }),
  )) {
    const size: number | string = sizeAt(second);
    if (typeof size === "string") return { second: null, missing: size };
    if (size <= most) {
      below = second;
      continue;
    }
    let above: number = second;
    while (above - below > staging.staging.tolerance.time) {
      const middle: number = (below + above) / 2;
      const between: number | string = sizeAt(middle);
      if (typeof between === "string") return { second: null, missing: between };
      if (between > most) above = middle;
      else below = middle;
    }
    return { second: above, missing: null };
  }
  return { second: null, missing: null };
}

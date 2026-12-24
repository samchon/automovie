import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieStagedRelation } from "@automovie/interface";

import type { AutoMovieKinematicsLoadReading } from "../../services/AutoMovieKinematicsLoadReading";
import { frameBodies } from "../solve-order/frameBodies";
import type { IMeasureContext } from "./IMeasureContext";
import { createContext } from "./createContext";
import { cutBodies } from "./cutBodies";
import { prepareLoads } from "./prepareLoads";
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
  const sizeAt = (second: number): number | string => {
    const load = prepareLoads(context, second, second < end ? "right" : "left")(
      statement,
    );
    if (load === null) return 0;
    return "type" in load
      ? load.missing
      : AutoMovieGeometryVector3.length(load.force);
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

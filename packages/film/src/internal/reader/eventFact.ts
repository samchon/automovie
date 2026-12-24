import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieShotPredicate,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IEventMeasure } from "./IEventMeasure";
import type { IFactReader } from "./IFactReader";

/**
 * Measure one declared fact. A fact that cannot be measured never holds, and
 * its reason names what is missing.
 */
export function eventFact(
  reader: IFactReader,
  fact: IAutoMovieShotPredicate,
): IEventMeasure {
  function measure(): number | string {
    if (fact.kind === "joint-angle") return reader.angle(fact);
    if (fact.kind === "position") {
      const at: IAutoMovieVector3 | string = reader.point(fact.subject);
      return typeof at === "string" ? at : at[fact.axis];
    }
    const from: IAutoMovieVector3 | string = reader.point(fact.from);
    if (typeof from === "string") return from;
    const to: IAutoMovieVector3 | string = reader.point(fact.to);
    return typeof to === "string"
      ? to
      : AutoMovieGeometryVector3.length(
          AutoMovieGeometryVector3.subtract(to, from),
        );
  }
  const value: number | string = fact.tolerance < 0
    ? "The tolerance is negative."
    : measure();
  if (typeof value === "string")
    return { holds: false, value: null, reason: value };
  const difference: number = value - fact.value;
  const holds: boolean = (fact.operator === "==" ? Math.abs(difference) : fact.operator === ">=" ? -difference : difference) <=
    fact.tolerance;
  return { holds, value, reason: holds ? "" :
    `The measured value is ${value} ${fact.kind === "joint-angle" ? "degrees" : "metres"}, not ${fact.operator} ${fact.value} within ${fact.tolerance}.` };
}

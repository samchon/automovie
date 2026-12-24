import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieFilmView,
  IAutoMovieShotPredicate,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IEventMeasure } from "./IEventMeasure";
import type { IFactReader } from "./IFactReader";
import { performedFacts } from "./performedFacts";

/**
 * Measure one declared fact. A fact that cannot be measured never holds, and
 * its reason names what is missing.
 *
 * @param source A sample of a performance, or a reader of facts for a staging.
 */
export function eventFact(
  source: Pick<IAutoMovieFilmView, "performance" | "environment"> | IFactReader, fact: IAutoMovieShotPredicate,
): IEventMeasure {
  const reader: IFactReader = "performance" in source
    ? performedFacts(source)
    : source;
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

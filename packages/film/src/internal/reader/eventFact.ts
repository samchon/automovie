import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieFilmView, IAutoMovieShotPredicate, IAutoMovieShotSpatialSelector, IAutoMovieVector3 } from "@automovie/interface";

import { eventSubject } from "./eventSubject";

export function eventFact(view: Pick<IAutoMovieFilmView, "performance" | "environment">, fact: IAutoMovieShotPredicate): boolean {
  function point(selector: IAutoMovieShotSpatialSelector): IAutoMovieVector3 | undefined {
    if (selector.kind === "point") return selector.position;
    if (selector.kind === "node") return eventSubject(view, selector.id)?.position;
    return undefined;
  }
  let value: number | undefined;
  if (fact.kind === "distance") {
    const from: IAutoMovieVector3 | undefined = point(fact.from);
    const to: IAutoMovieVector3 | undefined = point(fact.to);
    if (from && to) value = AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(to, from));
  } else if (fact.kind === "position") value = point(fact.subject)?.[fact.axis];
  else {
    const performer = eventSubject(view, fact.actor)?.performer;
    const joint = performer?.motion?.pose.joints.find((item): boolean => item.bone === fact.bone);
    if (joint) value = joint[fact.axis] ?? 0;
    else if (performer?.motion && performer.frames.some((frame): boolean =>
      frame.type === "joint" && frame.path.length === 1 && frame.path[0] === fact.bone)) value = 0;
  }
  if (value === undefined || !Number.isFinite(value) || !Number.isFinite(fact.value) ||
    !(fact.tolerance >= 0 && Number.isFinite(fact.tolerance))) return false;
  const difference: number = value - fact.value;
  return (fact.operator === "==" ? Math.abs(difference) : fact.operator === ">=" ? -difference : difference) <= fact.tolerance;
}

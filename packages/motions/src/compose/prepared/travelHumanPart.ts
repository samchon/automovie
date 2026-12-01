import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { IHumanTravel } from "./IHumanTravel";
import type { IHumanTravelSpan } from "./IHumanTravelSpan";
import { travelHumanBone } from "./travelHumanBone";

/*
 * How far any point of one of the body's audited parts can move over a span,
 * metres: its bone's travel and the turn of the farthest point it carries.
 */
export function travelHumanPart(span: IHumanTravelSpan, part: number): number {
  const travel: IHumanTravel = travelHumanBone(
    span,
    span.body.tangle.parts[part]!.bone,
  );
  return (
    travel.place +
    travel.turn *
      (span.body.tangle.parts[part]!.extent +
        AutoMovieEngineVector3.length(
          span.body.colliders.segments[part]!.offset,
        ))
  );
}

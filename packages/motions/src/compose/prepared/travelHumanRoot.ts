import { AutoMovieEngineVector3 } from "@automovie/engine";

import { readPreparedVector } from "../../perform/internal/readPreparedVector";
import type { IHumanTravel } from "./IHumanTravel";
import type { IHumanTravelSpan } from "./IHumanTravelSpan";
import { travelHumanCurve } from "./travelHumanCurve";
import { travelHumanInput } from "./travelHumanInput";

/*
 * How far the root can move over a span: the sum of what each root track moves
 * it, an input's turn carrying the place it holds. A weighted root track and a posture
 * read by the second are not bounded, so their travel is infinite.
 */
export function travelHumanRoot(span: IHumanTravelSpan): IHumanTravel {
  let place: number = 0;
  let turn: number = 0;
  for (const track of span.tracks) {
    if (
      track.type === "posture" &&
      track.channels.includes("root") &&
      track.from <= span.to &&
      span.from <= track.to
    )
      return { place: Infinity, turn: Infinity };
    if (track.type !== "root" || track.to < span.from || span.to < track.from)
      continue;
    if (track.weight !== undefined || track.mask !== undefined)
      return { place: Infinity, turn: Infinity };
    const input: IHumanTravel = travelHumanInput(span, track.input);
    place +=
      travelHumanCurve(track.position, span.from, span.to) +
      input.place +
      (input.turn === 0
        ? 0
        : input.turn *
          AutoMovieEngineVector3.length(
            readPreparedVector(track.position, span.from),
          ));
    turn += travelHumanCurve(track.rotation, span.from, span.to) + input.turn;
  }
  return { place, turn };
}

import type { IAutoMovieVector3 } from "@automovie/interface";

import { distance } from "../vectors/vector3";
import type { ILineContact } from "./ILineContact";
import type { ILineCourse } from "./ILineCourse";
import type { ITautLine } from "./ITautLine";
import { touchRound } from "./touchRound";

/**
 * Lay the arcs of a tight route again between the places where the line now leaves the stops
 * beside them.
 *
 * An arc that the slack adds continues in the direction of the next such place. The tight arc then
 * ends in that direction too, so both lie on one way over the body. An arc that its new neighbours
 * would no longer press on the body stays as it is.
 *
 * @param laid What each piece of `route` became, in the same order.
 */
export function relayContacts(
  route: ITautLine["pieces"], laid: readonly ILineCourse["pieces"][],
): ITautLine["pieces"] {
  const next: ITautLine["pieces"][number][] = [...route];
  for (let i: number = 0; i < route.length; ++i) {
    const piece = route[i]!;
    if (piece.type !== "contact") continue;
    const contact: ILineContact | null = touchRound(piece.body, startOf(i - 1), endOf(i + 1));
    if (contact) next[i] = contact;
  }
  for (let i: number = 0; i < route.length; ++i) {
    const piece = route[i]!;
    if (piece.type !== "span") continue;
    const [before, after] = [next[i - 1], next[i + 1]];
    const from: IAutoMovieVector3 = before?.type === "contact" ? before.to : piece.from;
    const to: IAutoMovieVector3 = after?.type === "contact" ? after.from : piece.to;
    next[i] = { ...piece, from, to, length: distance(from, to) };
  }
  return next;

  /** Where the line leaves the stop before a free stretch. */
  function startOf(index: number): IAutoMovieVector3 {
    for (const piece of laid[index]!.slice().reverse())
      if (piece.type === "hanging") return piece.span.start;
    const before = next[index - 1];
    const span = route[index]!;
    return before?.type === "contact" ? before.to : span.from;
  }

  /** Where the line meets the stop after a free stretch. */
  function endOf(index: number): IAutoMovieVector3 {
    for (const piece of laid[index]!)
      if (piece.type === "hanging") return piece.span.end;
    return route[index]!.to;
  }
}

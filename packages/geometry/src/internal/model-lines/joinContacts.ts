import type { IAutoMovieGeometryLineCourse } from "../../model/IAutoMovieGeometryLineCourse";
import type { ILineContact } from "./ILineContact";

/** Read arcs that follow each other on one body without a corner as one contact, by their shares of its length. */
export function joinContacts(
  arcs: readonly ILineContact[],
): IAutoMovieGeometryLineCourse.IContact {
  const [first, last] = [arcs[0]!, arcs.at(-1)!];
  let length: number = 0;
  let turn: number = 0;
  for (const arc of arcs) {
    length += arc.length;
    turn += arc.turn;
  }
  return {
    type: "contact",
    from: first.from,
    to: last.to,
    length,
    turn,
    radius: first.radius,
    at: (share) => {
      const [arc, own] = locate(share);
      return arc.at(own);
    },
    tangent: (share) => {
      const [arc, own] = locate(share);
      return arc.tangent(own);
    },
  };

  function locate(share: number): readonly [arc: ILineContact, share: number] {
    if (first === last) return [first, share];
    let left: number = share * length;
    for (const arc of arcs) {
      if (arc !== last && left > arc.length) left -= arc.length;
      else return [arc, share === 1 ? 1 : Math.min(1, left / arc.length)];
    }
    return [last, 1];
  }
}

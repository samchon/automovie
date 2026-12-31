import type { IAutoMovieGeometryLineCourse } from "../../model/IAutoMovieGeometryLineCourse";
import { distance } from "../vectors/vector3";
import type { ILineContact } from "./ILineContact";
import type { ILineCourse } from "./ILineCourse";
import { joinContacts } from "./joinContacts";

/**
 * Join the arcs that follow each other on one round body into one contact, unless they meet at an
 * angle.
 *
 * An arc that the slack adds can turn off the tight one by the angle that the course leaves within
 * its tolerance. Such arcs stay contacts of their own, because a reader divides a contact by its
 * radius alone.
 */
export function joinCourse({ taut, pieces }: ILineCourse): IAutoMovieGeometryLineCourse {
  const joined: (
    | IAutoMovieGeometryLineCourse.IContact
    | IAutoMovieGeometryLineCourse.IStretch
  )[] = [];
  let arcs: ILineContact[] = [];
  for (const piece of pieces) {
    if (piece.type === "contact") {
      if (piece.length <= 0) continue;
      const last: ILineContact | undefined = arcs.at(-1);
      if (last && (last.body !== piece.body || distance(last.tangent(1), piece.tangent(0)) > CORNER))
        close();
      arcs.push(piece);
    } else if (piece.type === "hanging") {
      close();
      const { start, end, length } = piece.span;
      joined.push({
        type: "stretch",
        from: start,
        to: end,
        // What is left of a budget may round to less than the distance.
        length: Math.max(length, distance(start, end)),
        unmet: piece.unmet,
      });
    } else if (piece.length > 0) {
      close();
      const { from, to, length } = piece;
      joined.push({ type: "stretch", from, to, length, unmet: null });
    }
  }
  close();
  return { tight: taut, pieces: joined };

  function close(): void {
    if (arcs.length > 0) joined.push(joinContacts(arcs));
    arcs = [];
  }
}

/**
 * The greatest angle between joined arcs, radians. A straight piece of length `p` over a corner `t`
 * misses the line by about `p * t / 4` more, which is a quarter of a nanometre for each metre.
 */
const CORNER: number = 1e-9;

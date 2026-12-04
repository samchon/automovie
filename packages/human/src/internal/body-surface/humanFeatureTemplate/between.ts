import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import type { ITemplate } from "./ITemplate";
import type { ISpan } from "./ISpan";
import { admit } from "./admit";

export function between(from: AutoMovieVector3Tuple, to: AutoMovieVector3Tuple, span: ISpan): ITemplate {
  const line: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.sub(
    to,
    from,
  );
  const length: number = Math.hypot(line[0], line[1], line[2]);
  if (length <= 0) throw new Error("feature template: the landmarks of " + span.name + " coincide");
  const along: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.scale(
    line,
    1 / length,
  );
  const side: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.cross(
    span.outward,
    along,
  );
  const breadth: number = Math.hypot(side[0], side[1], side[2]);
  if (breadth <= 1e-9 * Math.hypot(span.outward[0], span.outward[1], span.outward[2])) throw new Error("feature template: the outward direction of " + span.name + " runs along its span");
  const template: ITemplate = {
    name: span.name,
    class: span.class,
    segment: span.segment,
    centre: AutoMovieHumanSegmentFrame.mid(from, to),
    along,
    across: AutoMovieHumanSegmentFrame.scale(side, 1 / breadth),
    extent: { along: length / 2, across: span.half },
    height: span.height,
    ...(span.squareness === undefined ? {} : { squareness: span.squareness }),
    ...(span.flat === undefined ? {} : { flat: span.flat }),
  };
  admit(template);
  return template;
}

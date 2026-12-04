import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import type { ITemplate } from "./ITemplate";
import type { ISpan } from "./ISpan";
import type { ILine } from "./ILine";
import { line } from "./line";
import { unit } from "./unit";
import { admit } from "./admit";

export function curve(through: readonly AutoMovieVector3Tuple[], span: ISpan): ITemplate {
  const centre: ILine = line(through);
  const middle: number = centre.at(centre.length / 2);
  const along: AutoMovieVector3Tuple = unit(centre.tangent(middle));
  const side: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.cross(
    span.outward,
    along,
  );
  const breadth: number = Math.hypot(side[0], side[1], side[2]);
  if (breadth <= 1e-9 * Math.hypot(span.outward[0], span.outward[1], span.outward[2])) throw new Error("feature template: the outward direction of " + span.name + " runs along its centre line");
  const template: ITemplate = {
    name: span.name,
    class: span.class,
    segment: span.segment,
    centre: centre.point(middle),
    along,
    across: AutoMovieHumanSegmentFrame.scale(side, 1 / breadth),
    extent: { along: centre.length / 2, across: span.half },
    height: span.height,
    ...(span.squareness === undefined ? {} : { squareness: span.squareness }),
    ...(span.flat === undefined ? {} : { flat: span.flat }),
    through: through.map(
      (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [p[0], p[1], p[2]],
    ),
  };
  admit(template);
  return template;
}

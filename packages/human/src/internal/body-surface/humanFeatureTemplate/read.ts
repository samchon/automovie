import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import type { ITemplate } from "./ITemplate";
import type { IReading } from "./IReading";
import { direction } from "./direction";
import type { ILine } from "./ILine";
import { line } from "./line";
import { unit } from "./unit";
import { admit } from "./admit";

export function read(template: ITemplate, p: AutoMovieVector3Tuple, normal?: AutoMovieVector3Tuple): IReading {
  admit(template);
  const n: AutoMovieVector3Tuple = direction(template, normal);
  if (template.through === undefined) {
    const d: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.sub(
      p,
      template.centre,
    );
    return {
      x: AutoMovieHumanSegmentFrame.dot(d, template.along),
      y: AutoMovieHumanSegmentFrame.dot(d, template.across),
    };
  }
  const centre: ILine = line(template.through);
  const u: number = centre.nearest(p);
  const tangent: AutoMovieVector3Tuple = centre.tangent(u);
  const across: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.cross(
    n,
    tangent,
  );
  const length: number = Math.hypot(across[0], across[1], across[2]);
  if (!(length > 0)) throw new Error("feature template: the height of " + template.name + " stands along its centre line");
  const offset: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.sub(
    p,
    centre.point(u),
  );
  // Past an end the line runs on along its end tangent, so a point beyond it reads past `x = +-a` and meets the end's ramp.
  const past: number = u <= 0 || u >= centre.end
    ? AutoMovieHumanSegmentFrame.dot(offset, unit(tangent))
    : 0;
  return {
    x: centre.arc(u) - centre.length / 2 + past,
    y: AutoMovieHumanSegmentFrame.dot(
      offset,
      AutoMovieHumanSegmentFrame.scale(across, 1 / length),
    ),
  };
}

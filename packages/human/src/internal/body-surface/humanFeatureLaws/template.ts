import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieHumanFeatureTemplate } from "../../../generation/AutoMovieHumanFeatureTemplate";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";
import type { AutoMovieHumanFeatureLaws } from "../../../generation/AutoMovieHumanFeatureLaws";

import type { ILaw } from "./ILaw";

type IDatums = AutoMovieHumanFeatureLaws.IDatums;

export function template(law: ILaw, datums: IDatums, scale: number): AutoMovieHumanFeatureTemplate.ITemplate {
  if (scale <= 0) throw new Error("feature law: the length of " + law.name + " must be positive");
  if (law.landmarks.length === 2) {
    if (datums.to === undefined) throw new Error("feature law: " + law.name + " runs between two landmarks and was given one");
    return AutoMovieHumanFeatureTemplate.between(datums.from, datums.to, {
      name: law.name,
      class: law.class,
      segment: law.segment,
      outward: datums.outward,
      half: law.across * scale,
      height: law.height * scale,
    });
  }
  if (datums.along === undefined || law.along === undefined) throw new Error("feature law: " + law.name + " has one landmark and needs a long direction and a share along it");
  const outward: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
    datums.outward,
  );
  const along: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.perpendicular(
    datums.along,
    outward,
  );
  return {
    name: law.name,
    class: law.class,
    segment: law.segment,
    centre: [...datums.from],
    along,
    across: AutoMovieHumanSegmentFrame.unit(
      AutoMovieHumanSegmentFrame.cross(outward, along),
    ),
    extent: { along: law.along * scale, across: law.across * scale },
    height: law.height * scale,
  };
}

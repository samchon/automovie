import { AutoMovieCoreSolidVector } from "@automovie/core";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { AutoMovieHumanFeatureLaws } from "../../../generation/head/face/AutoMovieHumanFeatureLaws";
import type { AutoMovieHumanFeatureTemplate } from "../../../generation/head/face/AutoMovieHumanFeatureTemplate";
import { humanSegmentFramePerpendicular } from "../../kinematics/segment-frame/humanSegmentFramePerpendicular";
import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";
import { humanFeatureTemplateBetween } from "../feature-template/humanFeatureTemplateBetween";

/**
 * A law's template for a person.
 *
 * @param law The feature's law.
 * @param datums Its landmarks and directions in its segment's frame.
 * @param scale The person's length the law names, mm.
 */
export function humanFeatureLawsTemplate(
  law: AutoMovieHumanFeatureLaws.ILaw,
  datums: AutoMovieHumanFeatureLaws.IDatums,
  scale: number,
): AutoMovieHumanFeatureTemplate.ITemplate {
  if (scale <= 0)
    throw new Error("feature law: the length of " + law.name + " must be positive");
  if (law.landmarks.length === 2) {
    if (datums.to === undefined)
      throw new Error("feature law: " + law.name + " runs between two landmarks and was given one");
    return humanFeatureTemplateBetween(datums.from, datums.to, {
      name: law.name,
      class: law.class,
      segment: law.segment,
      outward: datums.outward,
      half: law.across * scale,
      height: law.height * scale,
    });
  }
  if (datums.along === undefined || law.along === undefined)
    throw new Error("feature law: " + law.name + " has one landmark and needs a long direction and a share along it");
  const outward: AutoMovieVector3Tuple = humanSegmentFrameUnit(datums.outward);
  const along: AutoMovieVector3Tuple = humanSegmentFramePerpendicular(
    datums.along,
    outward,
  );
  return {
    name: law.name,
    class: law.class,
    segment: law.segment,
    centre: [...datums.from],
    along,
    across: humanSegmentFrameUnit(
      AutoMovieCoreSolidVector.cross(outward, along),
    ),
    extent: { along: law.along * scale, across: law.across * scale },
    height: law.height * scale,
  };
}

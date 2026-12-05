import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import type { AutoMovieHumanFeatureLaws } from "../../../generation/AutoMovieHumanFeatureLaws";
import type { AutoMovieHumanFeatureTemplate } from "../../../generation/AutoMovieHumanFeatureTemplate";
import { humanFeatureTemplateBetween } from "../feature-template/humanFeatureTemplateBetween";
import { humanSegmentFramePerpendicular } from "../../kinematics/segment-frame/humanSegmentFramePerpendicular";
import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";


type IDatums = AutoMovieHumanFeatureLaws.IDatums;

/**
 * A law's template for a person.
 *
 * @param law The feature's law.
 * @param datums Its landmarks and directions in its segment's frame.
 * @param scale The person's length the law names, mm.
 *
 * @evidence contracts/development/implementation.md#principled-implementation A feature of one landmark is centred on it, long along the segment's direction made square to the outward direction and short along `outward x along`, so its height stands along the outward direction; a feature of two landmarks is `AutoMovieHumanFeatureTemplate.between` of them. Every size is the law's share times the person's length. Premise: `outward` is not along the long direction.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One branch on the number of landmarks.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No feature is named in the constructor; a nonpositive length, a missing end, a missing long direction and a missing share are refused.
 * @evidence contracts/development/common.md#meaningful-documentation States the frame, the units and where each number of the result comes from.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work The span's construction is the template record's own `between`.
 * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Returns one record.
 */
export function humanFeatureLawsTemplate(law: AutoMovieHumanFeatureLaws.ILaw, datums: IDatums, scale: number): AutoMovieHumanFeatureTemplate.ITemplate {
  if (scale <= 0) throw new Error("feature law: the length of " + law.name + " must be positive");
  if (law.landmarks.length === 2) {
    if (datums.to === undefined) throw new Error("feature law: " + law.name + " runs between two landmarks and was given one");
    return humanFeatureTemplateBetween(datums.from, datums.to, {
      name: law.name,
      class: law.class,
      segment: law.segment,
      outward: datums.outward,
      half: law.across * scale,
      height: law.height * scale,
    });
  }
  if (datums.along === undefined || law.along === undefined) throw new Error("feature law: " + law.name + " has one landmark and needs a long direction and a share along it");
  const outward: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    datums.outward,
  );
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
      AutoMovieEngineSolidVector.cross(outward, along),
    ),
    extent: { along: law.along * scale, across: law.across * scale },
    height: law.height * scale,
  };
}

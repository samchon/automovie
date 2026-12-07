import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { AutoMovieHumanFeatureTemplate } from "../../../generation/AutoMovieHumanFeatureTemplate";
import { humanFeatureTemplateAdmit } from "./humanFeatureTemplateAdmit";

/**
 * The template at a person: its place and extent by the skeleton's ratios, its height by its class.
 *
 * @param template The feature at the person it was stated on.
 * @param change The person's ratios at its segment.
 *
 * @evidence contracts/development/implementation.md#principled-implementation A feature fixed on a bone moves and stretches with the bone (its centre's components along its two directions take the two skeleton ratios, the third is kept); a bone's or a tendon's prominence is not tissue, so only a pad's height takes the tissue's ratio. The outline's exponent and the plateau's share are shape and are kept.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One branch on the class.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No feature is named in the law; nonpositive ratios and a template `admit` refuses are refused.
 * @evidence contracts/development/common.md#meaningful-documentation States what each ratio acts on.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure map coordinates no shared work.
 * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Returns one record.
 */
export function humanFeatureTemplateAt(template: AutoMovieHumanFeatureTemplate.ITemplate, change: IChange): AutoMovieHumanFeatureTemplate.ITemplate {
  for (const ratio of [change.along, change.across, change.tissue]) if (ratio <= 0) throw new Error("feature template: every ratio must be positive");
  humanFeatureTemplateAdmit(template);
  const { along, across }: AutoMovieHumanFeatureTemplate.ITemplate = template;
  const [a, b]: [number, number] = [
    AutoMovieEngineSolidVector.dot(template.centre, along),
    AutoMovieEngineSolidVector.dot(template.centre, across),
  ];
  const centre: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.add(
    template.centre,
    AutoMovieEngineSolidVector.add(
      AutoMovieEngineSolidVector.scale(along, (change.along - 1) * a),
      AutoMovieEngineSolidVector.scale(across, (change.across - 1) * b),
    ),
  );
  return {
    ...template,
    centre,
    extent: {
      along: template.extent.along * change.along,
      across: template.extent.across * change.across,
    },
    height: template.class === "pad"
      ? template.height * change.tissue
      : template.height,
  };
}

type IChange = AutoMovieHumanFeatureTemplate.IChange;

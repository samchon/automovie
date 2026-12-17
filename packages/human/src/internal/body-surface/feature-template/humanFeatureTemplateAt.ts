import { AutoMovieCoreSolidVector } from "@automovie/core";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { AutoMovieHumanFeatureTemplate } from "../../../generation/head/face/AutoMovieHumanFeatureTemplate";
import { humanFeatureTemplateAdmit } from "./humanFeatureTemplateAdmit";

/**
 * The template at a person: its place and extent by the skeleton's ratios, its height by its class.
 *
 * @param template The feature at the person it was stated on.
 * @param change The person's ratios at its segment.
 */
export function humanFeatureTemplateAt(
  template: AutoMovieHumanFeatureTemplate.ITemplate,
  change: IChange,
): AutoMovieHumanFeatureTemplate.ITemplate {
  for (const ratio of [change.along, change.across, change.tissue])
    if (
    ratio <=
    0
  )
    throw new Error("feature template: every ratio must be positive");
  humanFeatureTemplateAdmit(template);
  const { along, across }: AutoMovieHumanFeatureTemplate.ITemplate = template;
  const [a, b]: [number, number] = [
    AutoMovieCoreSolidVector.dot(template.centre, along),
    AutoMovieCoreSolidVector.dot(template.centre, across),
  ];
  const centre: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.add(
    template.centre,
    AutoMovieCoreSolidVector.add(
      AutoMovieCoreSolidVector.scale(along, (change.along - 1) * a),
      AutoMovieCoreSolidVector.scale(across, (change.across - 1) * b),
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

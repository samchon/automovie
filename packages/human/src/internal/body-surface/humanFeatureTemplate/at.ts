import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";
import type { AutoMovieHumanFeatureTemplate } from "../../../generation/AutoMovieHumanFeatureTemplate";

import type { ITemplate } from "./ITemplate";
import { admit } from "./admit";

type IChange = AutoMovieHumanFeatureTemplate.IChange;

export function at(template: ITemplate, change: IChange): ITemplate {
  for (const ratio of [change.along, change.across, change.tissue]) if (ratio <= 0) throw new Error("feature template: every ratio must be positive");
  admit(template);
  const { along, across }: ITemplate = template;
  const [a, b]: [number, number] = [
    AutoMovieHumanSegmentFrame.dot(template.centre, along),
    AutoMovieHumanSegmentFrame.dot(template.centre, across),
  ];
  const centre: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.add(
    template.centre,
    AutoMovieHumanSegmentFrame.add(
      AutoMovieHumanSegmentFrame.scale(along, (change.along - 1) * a),
      AutoMovieHumanSegmentFrame.scale(across, (change.across - 1) * b),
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

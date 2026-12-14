import {
  IAutoMovieFormationSubjectReviewDescription,
  IAutoMovieSubjectArtifact,
  IAutoMovieSubjectDescription,
  IAutoMovieSubjectReviewUnit,
  type IAutoMovieSubjectReviewTarget,
} from "@automovie/interface";

import { describe } from "../subject-description/describe";
import { formationDescription } from "./formationDescription";

export function resolveReviewUnit(
  artifact: IAutoMovieSubjectArtifact,
  target: IAutoMovieSubjectReviewTarget,
): IAutoMovieSubjectReviewUnit {
  const description:
    | IAutoMovieSubjectDescription
    | IAutoMovieFormationSubjectReviewDescription = target.subject.startsWith(
      "formation:",
    )
      ? formationDescription(artifact, target.subject)
      : describe(artifact, target.subject);
  return {
    version: 1,
    target,
    description,
    viewpointOwner: "inspection",
    deliveryEvidenceEligible: false,
  };
}

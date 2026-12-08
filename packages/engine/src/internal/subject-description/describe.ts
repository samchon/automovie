import {
  IAutoMovieSubjectArtifact,
  IAutoMovieSubjectDescription,
  type IAutoMovieDescribeSubject,
} from "@automovie/interface";

import { AutoMovieEngineSubjectDescriber } from "../../subject/AutoMovieEngineSubjectDescriber";

export function describe(
  artifact: IAutoMovieSubjectArtifact,
  subjectId: string,
  props?: IAutoMovieDescribeSubject.IProps,
): IAutoMovieSubjectDescription {
  const memberOffset: number = props?.memberOffset ?? 0;
  if (memberOffset < 0)
    throw new Error(
      `Subject member offset must be a whole number of members from the first, but was ${memberOffset}.`,
    );
  return new AutoMovieEngineSubjectDescriber(artifact, memberOffset).describe(
    subjectId,
  );
}

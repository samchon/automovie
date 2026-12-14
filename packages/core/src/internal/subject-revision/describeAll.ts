import {
  IAutoMovieSubjectArtifact,
  IAutoMovieSubjectDescription,
} from "@automovie/interface";

import { AutoMovieCoreSubjectDescriber } from "../../subject/AutoMovieCoreSubjectDescriber";

export function describeAll(
  artifact: IAutoMovieSubjectArtifact,
): IAutoMovieSubjectDescription[] {
  return new AutoMovieCoreSubjectDescriber(artifact).inventory();
}

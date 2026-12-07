import {
  IAutoMovieSubjectArtifact,
  IAutoMovieSubjectDescription,
} from "@automovie/interface";

import { AutoMovieEngineSubjectDescriber } from "../../subject/AutoMovieEngineSubjectDescriber";

export function describeAll(
  artifact: IAutoMovieSubjectArtifact,
): IAutoMovieSubjectDescription[] {
  return new AutoMovieEngineSubjectDescriber(artifact).inventory();
}

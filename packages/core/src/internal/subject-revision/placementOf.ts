import { IAutoMovieSubjectDescription } from "@automovie/interface";

export function placementOf(
  description: IAutoMovieSubjectDescription,
): unknown {
  return {
    transform: description.transform,
    owner: description.owner,
    space: description.space,
    prototype: description.prototype,
  };
}

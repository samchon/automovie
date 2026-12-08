import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { fastenAffordance } from "./fastenAffordance";

/** Read the named authored affordance. */
export function fastenSite(reader: IAutoMovieMotionHumanPropReader, id: string, axis: string): IAutoMovieAffordance {
  const site: IAutoMovieAffordance | undefined = reader.prop.affordances?.find(
    (candidate: IAutoMovieAffordance): boolean => candidate.id === id,
  );
  return site ?? fastenAffordance(axis, id, "the prop has no affordance with this id", "name one of its affordances");
}

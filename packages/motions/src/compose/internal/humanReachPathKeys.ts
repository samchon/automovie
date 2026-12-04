import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHumanPathKey } from "../../internal/prepared-tracks/IHumanPathKey";
import { prepareHumanPathKeys } from "../prepared/prepareHumanPathKeys";

/*
 * Key the path between its authored rests, including the places it passes
 * inside each span. A closed path can have the same goal at both ends.
 */
export function humanReachPathKeys(
  path: (t: number) => IAutoMovieRigidTransform,
  stops: readonly number[],
): readonly Pick<IHumanPathKey, "type" | "time">[] {
  return prepareHumanPathKeys(path, stops);
}


import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { createWardrobeRefusal } from "./createWardrobeRefusal";

/**
 * Local affordance lookup with one actionable createWardrobeRefusal for absent or
 * incompatible sockets.
 */
export function readWardrobeAffordance(
  prop: IAutoMovieMotionHumanPropReader["prop"],
  id: string,
  kind?: IAutoMovieAffordance["kind"],
): IAutoMovieAffordance {
  const found: IAutoMovieAffordance | undefined = prop.affordances?.find(
    (point: IAutoMovieAffordance): boolean =>
      point.id === id && (kind === undefined || point.kind === kind),
  );
  if (found === undefined)
    throw createWardrobeRefusal(
      "opening",
      id,
      "the wearable does not declare a compatible contact",
    );
  return found;
}

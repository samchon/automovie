import type { IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { standsStill } from "./standsStill";

/** A person stands on the places that both feet have at the begin until something else bears them. */
export function standsUntil(person: string, lasts: IAutoMovieInstantReference): IAutoMovieStagingGroup {
  return standsStill(person, here(), lasts);
}

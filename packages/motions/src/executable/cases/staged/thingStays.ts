import type { IAutoMovieInstantReference, IAutoMovieStagingRelation } from "@automovie/interface";

import { during } from "../../../internal/statement/during";
import { held } from "../../../internal/statement/held";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";

/** A thing stays where it stood at the begin: the relation `<thing> stands`. `null`, to the end. */
export function thingStays(thing: string, until: IAutoMovieInstantReference | null = null): IAutoMovieStagingRelation {
  return { type: "relation", id: `${thing} stands`, location: here(), during: during(STAGE_START, until), meet: "frames", a: held(onPart(thing), STAGE_START), b: onPart(thing) };
}

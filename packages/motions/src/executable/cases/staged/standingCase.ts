import type { IAutoMovieStagingStatement } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { GROUND } from "./GROUND";
import type { IStagedCase } from "./IStagedCase";
import { standsStill } from "./standsStill";

/** One person, `a`, stands at the origin on both feet, faces +Z and does something above them. */
export function standingCase(name: string, seconds: number, does: () => readonly IAutoMovieStagingStatement[]): IStagedCase {
  return {
    name,
    stage: () => {
      const placed: IPlacedModel = placePerson({ id: "a", person: "m-average", at: { x: 0, y: 0, z: 0 } });
      return { seconds, bodies: [GROUND, placed.body], declarations: [placed.declaration], statements: [standsStill("a", here()), ...does()] };
    },
  };
}

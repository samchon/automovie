import type { IAutoMovieStagingStatement } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { GROUND } from "./GROUND";
import type { IStagedCase } from "./IStagedCase";
import { standsStill } from "./standsStill";

/**
 * One person, `a`, stands at the origin, faces +Z and does something.
 *
 * @param stands What bears the person. Both feet stay where they are when it is absent.
 * @param beside Further bodies.
 */
export function standingCase(
  name: string,
  seconds: number,
  does: () => readonly IAutoMovieStagingStatement[],
  stands: () => readonly IAutoMovieStagingStatement[] = () => [standsStill("a", here())],
  beside: () => readonly IPlacedModel[] = () => [],
): IStagedCase {
  return {
    name,
    stage: () => {
      const placed: IPlacedModel = placePerson({ id: "a", person: "m-average", at: { x: 0, y: 0, z: 0 } });
      const others: readonly IPlacedModel[] = beside();
      return {
        seconds, bodies: [GROUND, placed.body, ...others.map(({ body }) => body)], declarations: [placed.declaration, ...others.map(({ declaration }) => declaration)],
        statements: [...stands(), ...does()],
      };
    },
  };
}

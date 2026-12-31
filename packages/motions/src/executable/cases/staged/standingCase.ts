import type { IAutoMovieStagingStatement } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { GROUND } from "./GROUND";
import type { IStagedCase } from "./IStagedCase";
import { standsStill } from "./standsStill";
import { ORIGIN } from "../../../internal/statement/ORIGIN";

/**
 * One person, `a`, stands at the origin, faces +Z and does something.
 *
 * @param seconds How long it lasts. `null`, until the last moment that its statements name.
 * @param stands What bears the person. Both feet stay where they are when it is absent.
 * @param beside Further bodies. The argument is whoever the case does not name.
 */
export function standingCase(
  name: string,
  seconds: number | null,
  does: () => readonly IAutoMovieStagingStatement[],
  stands: () => readonly IAutoMovieStagingStatement[] = () => [standsStill("a", here())],
  beside: (person: IStagedCase.PersonName) => readonly IPlacedModel[] = () => [],
): IStagedCase {
  return {
    name,
    stage: (person, lead) => {
      const placed: IPlacedModel = lead ?? placePerson({ id: "a", person, at: ORIGIN });
      const others: readonly IPlacedModel[] = beside(person);
      return {
        ...(seconds === null ? {} : { seconds }), bodies: [GROUND, placed.body, ...others.map(({ body }) => body)], declarations: [placed.declaration, ...others.map(({ declaration }) => declaration)],
        statements: [...stands(), ...does()],
      };
    },
  };
}

import type {
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolveContactEvents,
} from "@automovie/interface";

import type { IStriking } from "./IStriking";
import type { Measured } from "./Measured";
import { prepareMeasured } from "./prepareMeasured";

/**
 * A person's body as the contact search measures it.
 */
export function prepareBody(
  person: IAutoMovieMotionHumanSegment.IPerson,
  strikes: readonly IStriking[],
  byWeapon: ReadonlyMap<string, IStriking>,
): IAutoMovieResolveContactEvents.IBody {
  const measured: (
    stops: IAutoMovieResolveContactEvents.IStops,
  ) => Measured = prepareMeasured(person, strikes, byWeapon);
  return {
    id: person.performer.subject,
    stopped: measured,
    ...measured([]),
  };
}

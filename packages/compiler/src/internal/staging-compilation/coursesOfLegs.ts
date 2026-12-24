import type { ILooseCourse } from "./ILooseCourse";
import type { ILooseLeg } from "./ILooseLeg";
import type { ITimed } from "./ITimed";
import { bodiesOfRequest } from "./bodiesOfRequest";
import { looseKey } from "./looseKey";

/** Name the runs of a leg by what moves in them, before anybody has ended the leg at a second. */
export function coursesOfLegs(
  { staging }: Pick<ITimed, "staging">,
  legs: readonly ILooseLeg[],
): readonly ILooseCourse[] {
  return legs.map(({ request, before, runs }) => ({
    bodies: bodiesOfRequest(request),
    members: looseKey(staging, request),
    before,
    runs,
    stopped: [],
  }));
}

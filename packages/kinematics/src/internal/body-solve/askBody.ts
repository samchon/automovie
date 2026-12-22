import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IBodyActor } from "./IBodyActor";
import type { IBodyDemand } from "./IBodyDemand";

/** Read what a subject asks of its body at an instant, null for one without a pose. */
export function askBody({ member, demand }: Pick<IBodyActor, "member" | "demand">, subject: Reader.ISubject | null,
  instant: Reader.IInstant): IBodyDemand | null {
  return subject?.bones && subject.motion
    ? demand(subject, instant, (limb) => member.loose(limb, instant), (limb) => member.terms(limb, instant)) : null;
}

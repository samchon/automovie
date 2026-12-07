import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeRide } from "../../../core/AutoMovieArchetypeRide";
import type { IArchetypeCaptureSubject } from "./IArchetypeCaptureSubject";

/** Sample a moving capture from its ride, keeping the optional neutral model. */
export function createMovingArchetypeCaptureSubject<Id extends string, Dimension extends string>(
  name: string,
  ride: AutoMovieArchetypeRide.IRide<Id, Dimension>,
  reference?: AutoMovieArchetype,
): IArchetypeCaptureSubject {
  return {
    members: [
      {
        name,
        reference,
        at: (seconds: number) => ride.at(seconds),
      },
    ],
    duration: ride.duration,
    instants: ride.instants,
  };
}

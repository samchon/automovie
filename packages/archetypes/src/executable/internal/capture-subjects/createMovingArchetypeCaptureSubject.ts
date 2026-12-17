import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeRide } from "../../../core/AutoMovieArchetypeRide";
import { requireStockArchetype } from "../../../internal/seeded-parameters/requireStockArchetype";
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
        at: (seconds: number) => {
          const sample = ride.at(seconds);
          // A ride can offer its rest model after refusing an articulation.
          // A capture must report that finding instead of drawing a still.
          const articulation = sample.articulation;
          if (articulation !== undefined) requireStockArchetype(articulation);
          return sample;
        },
      },
    ],
    duration: ride.duration,
    instants: ride.instants,
  };
}

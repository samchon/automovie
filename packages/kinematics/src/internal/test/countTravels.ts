import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { prepareMovementGround } from "../clearance-measuring/prepareMovementGround";

/**
 * Count how often a clearance reader prepares the way of a body's links.
 *
 * Whoever joins the curves of a body reads its id once, to name it in what it reports. What
 * all readers of a movement share reads ids too, so it is prepared here from the movement
 * that does not count.
 *
 * @param body Number of the body whose way is counted.
 */
export function countTravels(
  movement: AutoMovieKinematicsClearanceMeasuring.IMovement,
  body: number,
): countTravels.ICounted {
  let travels: number = 0;
  const { staging } = movement;
  return {
    travels: () => travels,
    movement: {
      ...movement,
      ground: prepareMovementGround(movement),
      staging: {
        ...staging,
        bodies: staging.bodies.map((one, number) => number !== body ? one : {
          ...one,
          get id(): string {
            ++travels;
            return one.id;
          },
        }),
      },
    },
  };
}

export namespace countTravels {
  /** The same movement with a count. */
  export interface ICounted {
    /** The movement whose body counts. */
    readonly movement: AutoMovieKinematicsClearanceMeasuring.IMovement;

    /** The number of preparations until now. */
    readonly travels: () => number;
  }
}

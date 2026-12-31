import type { AutoMoviePhysicsInfluencePreparing } from "@automovie/physics";

/**
 * Everything on which a flight depends, without the numbers that its staging gives.
 *
 * An edit elsewhere renumbers bodies and statements and leaves the flight as it was. So each of them is named by its
 * place among those that the flight names. Two flights with equal values here are the same flight.
 */
export interface IFlightInput<Asked> {
  /** Id of the body that flies. */
  readonly body: string;

  /** What was asked of it beside the forces. */
  readonly asked: Asked;

  /** What acts on it, without the functions that take doubts, or `null` when only weight does. */
  readonly forces: AutoMoviePhysicsInfluencePreparing.IProps | null;

  /** The number in the staging of each body that is named here. */
  readonly bodies: readonly number[];

  /** The number in the staging of each statement that is named here. */
  readonly statements: readonly number[];
}

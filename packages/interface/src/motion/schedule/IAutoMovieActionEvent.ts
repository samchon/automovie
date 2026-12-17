/**
 * A named instant of one performer's placed action, on the film's clock.
 *
 * The action's own start is already added to its local event time.
 */
export interface IAutoMovieActionEvent {
  /** Film seconds. */
  seconds: number;

  /** The performer's subject id. */
  performer: string;

  /** The placed action's name, such as `pickUp`. */
  action: string;

  /** The event's name within the action, such as `gripClosed`. */
  name: string;
}

import type { AutoMovieMotionHumanActionKey } from "../../action/AutoMovieMotionHumanActionKey";
import type { IAutoMovieMotionHumanPrepared } from "../../performance/IAutoMovieMotionHumanPrepared";

/**
 * A resolved action placement available to another action: performer, action
 * family, prepared motion and film-time boundaries. The motion remains evaluated on its own
 * action-local clock.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanPlacedAction {
  /** Its performer. */
  subject: string;

  /** Its name. */
  name: AutoMovieMotionHumanActionKey;

  /** The action it is a row of; its own name when it is none. */
  family: AutoMovieMotionHumanActionKey;

  /** Its parameters. */
  params: object;

  /** Its prepared motion, on its own seconds. */
  motion: IAutoMovieMotionHumanPrepared;

  /** Film second of its time zero. */
  offset: number;

  /** Film second it becomes active. */
  entryTime: number;

  /** Film second it stops: its cut or its end, as placed so far. */
  end: number;
}

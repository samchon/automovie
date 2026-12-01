/*
 * The seconds of a motion a part is kept to.
 */
export interface IHumanWindow {
  /* The first second kept. */
  start: number;

  /* The last second kept, after `start`. */
  end: number;

  /* The duration of the motion its shares are of, seconds. */
  duration: number;
}

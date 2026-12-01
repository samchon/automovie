/*
 * A map of a part's seconds, `t` to `offset + scale t`.
 */
export interface IHumanRetiming {
  /* The second the part's zero lands on. */
  offset: number;

  /* Seconds it now takes per second it took, positive. */
  scale: number;

  /* The duration of the motion its shares are of, seconds. */
  from: number;

  /* The duration of the motion they are now of, seconds. */
  to: number;
}

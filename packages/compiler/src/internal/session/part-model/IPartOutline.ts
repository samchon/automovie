/** What an occurrence has to know of a registered part model before it is compiled. */
export interface IPartOutline {
  /** Whether the model contains itself, however deep. */
  readonly cyclic: boolean;

  /**
   * Whether a seed given to its root decides anything in it. Its own seed is left out of
   * account, since the given one takes its place.
   */
  readonly draws: boolean;
}

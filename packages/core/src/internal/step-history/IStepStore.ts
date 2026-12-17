/** The kept states of one fixed-step cursor. */
export interface IStepStore {
  /** Steps between kept states. */
  readonly stride: number;

  /** Keep the held state when its step is the next multiple of the stride. */
  record(): void;

  /**
   * Bring the cursor to a step from the nearest state at or before it.
   *
   * @param advance Advances the cursor to a later step. It never passes a step
   *   whose state is kept.
   */
  seek(step: number, advance: (to: number) => void): void;

  /**
   * Drop every state at or after a step whose input changed. A cursor at or
   * past that step returns to the latest state before it, or to step zero.
   */
  invalidate(from: number): void;
}

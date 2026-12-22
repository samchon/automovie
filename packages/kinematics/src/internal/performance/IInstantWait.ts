/** A declaration that takes its time from an instant of a placed action. */
export interface IInstantWait {
  /** The action or the spoken line that waits. */
  readonly waiter: string;
  readonly performer: string;
  readonly action: string;

  /** Null waits for the decisive instant. */
  readonly name: string | null;
}

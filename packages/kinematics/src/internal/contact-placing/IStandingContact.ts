/** Where one relation keeps its frames on each other, as far as it is known before others give way to it. */
export interface IStandingContact {
  /** Number of the statement. */
  readonly statement: number;

  /** Its value along `+X` from `a` to `b`, metres. */
  readonly x: number;

  /** Its value along `+Z`, metres. */
  readonly z: number;

  /** Its turn about `+Y`, degrees, or `null` when nothing tells it. */
  readonly turn: number | null;
}

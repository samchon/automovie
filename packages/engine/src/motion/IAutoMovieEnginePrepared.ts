/**
 * A motion kernel prepared once, ready to read.
 *
 * @template Value What the kernel prepared.
 */
export interface IAutoMovieEnginePrepared<Value> {
  /** Discriminator of a prepared kernel. */
  success: true;

  /** What was prepared. */
  value: Value;
}

/** A specialized entry reports paths relative to its authored declaration. */
export interface IMotionSourceScope {
  /** Identity before the compiler wraps this declaration in a command. */
  readonly source: object;

  /** Identity assigned during the ordinary alias-preserving snapshot. */
  owned?: object;
}

/**
 * Cancellation input for synchronous immutable-artifact publication; an
 * event-loop abort cannot interrupt work already running.
 */
export interface IAutoMovieFilePublicationOptions {
  /**
   * Synchronous cooperative cancellation query; absent means continue.
   *
   * Return `true` to stop before publishing and `false` to continue. Throwing
   * or returning a non-boolean fails the operation. The query must not return a
   * Promise. The publisher checks it only before serialization and file work;
   * the caller owns its cost and captured state.
   */
  cancelled?: () => boolean;
}

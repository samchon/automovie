/**
 * A material site before display corrections.
 *
 * @todo Waits for the engine's one declaration of a model by a registered
 *   generator, and its contacts that begin. Then those replace the human fields
 *   here.
 */
export interface IAutoMoviePerformanceSite {
  readonly type: "site";
  readonly performer: string;
  /** A Human site uses one socket or region name with +Y outward and +Z forward. */
  readonly path: readonly [string, ...string[]];
  readonly feature?: never;
}

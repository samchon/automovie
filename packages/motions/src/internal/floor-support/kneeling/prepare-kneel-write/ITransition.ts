/**
 * A foot's course between two keys: whether it stays, and the shares of the
 * phase at which it lifts off and strikes.
 */
export interface ITransition {
  still: boolean;
  lift: number;
  strike: number;
}

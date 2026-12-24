/** Values filed under paths of steps, one map for each step. Plain data, so it can be stored and digested. */
export interface IPathTree<Step, Value> {
  value?: Value;
  readonly next: Map<Step, IPathTree<Step, Value>>;
}

/**
 * Optional observer hooks for tracking BVH node visits and support tests
 * during metaball field evaluation.
 */
export interface IEvaluateMetaballObserver {
  readonly onNodeVisit?: () => void;
  readonly onSupportTest?: () => void;
}

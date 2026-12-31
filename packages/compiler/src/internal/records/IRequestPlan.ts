/**
 * Trustworthy planner-proven consumer use counts for intermediates within one
 * outermost request.
 *
 * Only queries whose complete consumer set in the request (including reports,
 * aliases, pins and callbacks) has been accounted for appear here. Any query
 * absent from `queries`, any key mapped to `"retain"`, or any request running
 * under an active archive writer remains conservative until request end.
 */
export interface IRequestPlan {
  readonly queries: ReadonlyMap<
    string,
    {
      /** Uniform proven consumer count per distinct key of this query, or `"retain"` to dominate defaults. */
      readonly defaultUses?: number | "retain";

      /** Exact per-input canonical version (`versionOf`) overrides or `"retain"`. */
      readonly byInput?: ReadonlyMap<string, number | "retain">;
    }
  >;
}

# Invalidation and publication

## Capture inputs

Capture each edit once. Compare the inputs each result reads, including units, frame, seed and whether a value was supplied or drawn. Equal numbers can carry different constraints.

## Rebuild on demand

Invalidate all descendants, including skipped results. Rebind references after a layout change. At a join, check every changed input before deciding to reuse the result.

```mermaid
flowchart TD
    A[Requested result] --> R{Accepted result available?}
    R -->|No| N[Compute from current inputs]
    R -->|Yes| B{Any changed input?}
    B -->|No| C[Read accepted result]
    B -->|Yes| D[Recompute]
    D --> E{Same value, provenance and findings?}
    E -->|Yes| F[Stop on this edge]
    E -->|No| G[Notify dependent readers]
```

## Publish a revision

Before dispatching asynchronous work, copy mutable inputs or hold a read lock on their storage until the last reader finishes. Release locks on failure and cancellation too. A revision check at publication cannot prevent mixed reads.

Stage results privately per instance. Publish a successful read only while its starting snapshot remains current. Discard provisional writes on refusal or exception. Never let a late completion overwrite a newer success.

Retain only the latest accepted snapshot in the reader. Let older views read their own inputs without retaining a chain of edits. Detach mutable outputs before returning them. [Challenge reuse](../verification/reuse.md) against fresh construction.

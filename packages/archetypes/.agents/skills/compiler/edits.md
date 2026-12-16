# Invalidation and publication

Capture each edit once. Compare the inputs each result reads, including units, frame, seed and whether a value was supplied or drawn. Equal numbers can carry different constraints.

Invalidate forward through all dependent results, even those skipped by this request. Rebind references when the layout changes. Rebuild on demand. Stop propagation only when every observable result, including provenance and findings, is unchanged.

Before dispatching asynchronous work, copy mutable inputs or hold a read lock on their storage until the last reader finishes. Release locks on failure and cancellation too. A revision check at publication cannot prevent mixed reads.

Stage results privately per instance. Keep inputs alive and immutable through each read. Publish a successful read only if its starting snapshot is still current. Discard provisional writes on refusal or exception. Never let a late completion overwrite a newer success.

Retain only the latest accepted snapshot in the reader. Let older views read their own inputs without retaining a chain of edits. Detach mutable outputs before returning them. [Challenge reuse](../verification/reuse.md) against fresh construction.

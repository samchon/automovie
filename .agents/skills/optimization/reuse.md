# Store a result

## Decide

- Reuse the owning operation's result, witnesses and findings while they answer the request. When a consumer needs another quantity, request it from its owner. Keep construction from raw inputs there. Never reconstruct an available result from a drawing, rounded fields or a second implementation.
- Share read-only access to frozen data while valid. Give writers separate copies. Before storage, copy buffers another owner can change.
- Compare a single traversal, an index with constant-time lookups and a prepared query, including construction and storage. Discard local indexes at the end of the call or request.
- Store a result only when repeated inputs save more work than keying, comparing, copying and maintaining the entry.
- Move repeated preparation to the stage that owns its inputs and demand. Never cache misplaced work.
- Cache calculation results across requests only in an `@automovie/compiler` session. Allow a reader bound to one snapshot to retain prepared data for its lifetime. Never use it as a store for other requests.
- Give each store one owner and a way to release it. Size the store for alternating inputs within the memory budget.
- Never store in a module-level cache, a `WeakMap`, a property of an input or a cache passed as a parameter.
- Reuse a scratch buffer across calls only if no call reads another call's data, no reference escapes and each nested call gets its own buffer.

## Key

- Reuse a validation only while every fact it checked still holds. Recheck after a callback that can change those facts. Keep distinct histories if they can change a later decision.
- Include the code version, lookups that find nothing and every input affecting the result or findings. Exclude unread inputs.
- Compare inputs exactly, including the sign of zero. Never round them.

## Change an input

- Recompute invalidated results only on request. When the result and ordered findings match exactly, retain their dependents.
- Track a curve by the pieces between adjacent knots. Rebuild only pieces that read a changed input, including either neighbor that uses a changed endpoint or rate.
- Publish a result only after its requested calculation finishes for the current inputs. Preserve any partial answer with its findings and mark omitted work. Keep earlier readers intact after a failed edit.

## Test

- For a reusable result, repeat the request, then change an unread input. Require reuse in both cases.
- Vary each read input and the code version separately. Require recomputation for unseen inputs. Undo each edit and compare the answer and findings with a fresh calculation.
- Change a finding alone and require each consumer that reads it to see the change.
- After a failed edit, require the old reader's original answer and the current request's findings.

## Tables

- Generate tables from the source law in the same package. For measured tables, record the source, conditions and range.
- Count generation, regeneration, retained bytes, memory accesses, lookups and misses on real requests. Test the range, boundaries and failures through consumers. Check [approximation error](accuracy.md#approximate) against the source law where available.
- Outside the range, evaluate the source law. For measurements, return the nearest value with a finding only if the contract permits it. Otherwise report the gap.

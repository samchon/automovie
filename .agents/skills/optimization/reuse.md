# Store a result

## Decide

- Lend frozen data while valid. Give writers separate copies. Before storage, copy buffers another owner can change.
- Replace repeated linear scans with call- or request-scoped O(1) index maps and prepared queries. Build once per call or preparation and discard at its end.
- Store a result only if equal inputs recur and the calculation costs more than the key, comparison and copy.
- Move repeated preparation and misplaced work to the proper earlier stage. Never hide either with a cache.
- Only the `@automovie/compiler` session may store results across requests. Give each store one owner and a release. Size it for at least the number of alternating inputs.
- Never store in a module-level cache, a `WeakMap`, a property of an input or a cache passed as a parameter.
- Keep a scratch buffer across calls only if no call reads what another left, no reference escapes and a nested call gets its own.

## Key

- Reuse a validation only while every fact it checked still holds. Recheck after a callback that can change those facts. Keep distinct histories if they can change a later decision.
- Include the code version, lookups that find nothing and every input affecting the result or findings. Exclude unread inputs.
- Compare inputs exactly, including the sign of zero. Never round them.

## Change an input

- Recompute dependent results only on request. If a result and its findings match the previous ones, keep what depends on it.
- Track a curve by the pieces between adjacent knots. Rebuild only pieces that read a changed input, including either neighbor that uses a changed endpoint or rate.
- Replace stored results only with complete results for current inputs. Preserve the old result when an edit yields none.

## Test

- Repeat a request and change an unread input. Require the stored result.
- Vary each read input and the code version separately. Require recomputation. Restore the input and require the original result.
- Change a finding alone and require each consumer that reads it to see the change.
- After an edit yielding no result, require the previous result to remain readable.

## Tables

- Generate each table programmatically from its source calculation. Keep both in the table's package.
- Measure generation, regeneration, retained bytes, memory accesses, lookups and misses over real requests. Test the valid range, its boundaries and each failure condition under the [approximation rules](accuracy.md#approximate).
- Outside the table's range, use the source calculation or give the nearest value with a finding.
- A table of measured values names its source, conditions and range. A table with neither a calculation nor a source is hardcoding.

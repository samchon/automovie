# Store a result

## Decide

- Lend frozen data to readers for as long as it stays valid. Give a writer its own copy and copy any buffer another owner can change before storing it.
- Build call-scoped or request-scoped O(1) index maps and prepared query objects once for the life of a call or preparation, then discard them when it ends, instead of repeating linear scans.
- Store a result only if equal inputs recur and the calculation costs more than the key, comparison and copy.
- Never add a cache to hide repeated preparation or work that belongs in an earlier stage; hoist that preparation instead.
- Keep a store across requests only in the `@automovie/compiler` session, with one owner and a release. Derive its capacity from the inputs that alternate and hold at least that many.
- Never store in a module-level cache, a `WeakMap`, a property of an input or a cache passed as a parameter.
- Keep a scratch buffer across calls only if no call reads what another left, no reference escapes and a nested call gets its own.

## Key

- Include every input that can change the result or its findings, the version of the code and a lookup that finds nothing. Leave out what the calculation does not read.
- Compare inputs exactly, including the sign of zero. Never round them.

## Change an input

- Recompute a dependent result only when it is requested. When the new one equals the old, findings included, keep what was derived from it.
- Track a curve by the pieces between adjacent knots. Rebuild only pieces that read a changed input, including either neighbor that uses a changed endpoint or rate.
- Replace a stored result only with a complete one whose inputs are still current. An edit that gives no result leaves the stored one in place.

## Test

- Repeat a request, and change an input that the result does not read. Require the stored result.
- Change each input that it reads, and the code version, one at a time. Require a recomputation. Change the input back and require the original result.
- Change a finding alone and require each consumer that reads it to see the change.
- Make an edit that gives no result. Require the earlier result to stay readable.

## Tables

- Generate a table with a program from its source calculation, and keep both in the table's package.
- Measure generation, regeneration, retained bytes, memory accesses, lookups and misses over real requests. Test the valid range, its boundaries and each failure condition under the [approximation rules](accuracy.md#approximate).
- Outside the table's range, use the source calculation or give the nearest value with a finding.
- A table of measured values names its source, conditions and range. A table with neither a calculation nor a source is hardcoding.

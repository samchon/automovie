# Store a result

## Decide

- Pass a result directly where one caller reaches all its consumers.
- Build call-scoped or request-scoped O(1) index maps and prepared query objects once for the life of a call or preparation, then discard them when it ends, instead of repeating linear scans.
- Store it only if equal inputs return and the calculation costs more than the key, comparison and copy.
- Never add a cache to hide repeated preparation or work that belongs in an earlier stage; hoist that preparation instead.
- Keep a store across requests only in the `@automovie/compiler` session, with one owner, a release and a size limit no smaller than the number of inputs that alternate.
- Never store in a module-level cache, a `WeakMap`, a property of an input or a cache passed as a parameter.
- Keep a scratch buffer across calls only if no call reads what another left, no reference escapes and a nested call gets its own.

## Key

- Include every input that can change the result or its findings, the version of the code and a lookup that finds nothing. Leave out what the calculation does not read.
- Compare inputs exactly, including the sign of zero. Never round them.

## Change an input

- Recompute a dependent result only when it is requested. When the new one equals the old, findings included, keep what was derived from it.
- Copy a buffer that another owner can change before you store it. Give a reader that changes a stored value its own copy.
- Replace a stored result only with a complete one whose inputs are still current. An edit that gives no result leaves the stored one in place.

## Test

- Repeat a request, and change an input that the result does not read. Require the stored result.
- Change each input that it reads, and the code version, one at a time. Require a recomputation. Change the input back and require the original result.
- Make an edit that gives no result. Require the earlier result to stay readable.

## Tables

- Generate a table with a program from its source calculation, and keep both in the table's package.
- Outside the table's range, use the source calculation or give the nearest value with a finding.
- A table of measured values names its source, conditions and range. A table with neither a calculation nor a source is hardcoding.

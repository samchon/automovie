# Store a result

## Decide

Pass a result directly to its consumers where one caller reaches them all. Store it only if equal inputs return at the real caller and the calculation costs more than the key, comparison and copy.

Keep a store across requests and edits only in the `@automovie/compiler` session, with one owner, a release and a size limit no smaller than the number of inputs the caller alternates between. Keep a prepared state, such as a simulation checkpoint, only as explicit data that its compiler service holds and passes to its readers. Never hold a result anywhere else, such as a module-level cache, a `WeakMap` memo, a property attached to an input or a cache passed through parameters.

Keep a preallocated scratch buffer across calls only if no call reads a value another left in it, no reference to it escapes and a nested call gets its own.

## Key

- Include every input that can change the result or its findings, with the version of the code and each live value the calculation reads, including a lookup that finds nothing. Leave out fields it does not read. Raise a version number kept by hand in the change that alters the output.
- Compare inputs exactly, including the sign of zero. Never round an input or match it within a tolerance.

## Change an input

- Recompute a dependent result only when it is requested. Where it equals the stored one for its consumer, refusals and warnings included, keep what that consumer derived from it.
- Copy a buffer that another owner can change before storing it, or take over its ownership. Give a reader that changes a stored value its own copy.
- Replace a stored result only with a complete one whose inputs are still current. A refusal or a late result leaves the stored one in place.

## Test

- Repeat a request with equal inputs, and change an input the result does not read. Require the stored result without a recomputation.
- Change each input the result reads, and the code version, one at a time. Require a recomputation. Change the input back and require the original result.
- Refuse an edit. Require the earlier result to stay readable.

## Tables

Build a precomputed table with a program from its source calculation, and keep both in the table's package. State its range, and refuse an input outside it or pass it to the source calculation. Test the interpolation error between the table's points.

A table of measured values names its source, conditions and range instead of a source calculation. A table with neither is hardcoding.

# Store a result

## Decide

Pass a result directly to its consumers where one caller reaches them all. Store it only if equal inputs return at the real caller and the calculation costs more than the key, comparison and copy.

Keep a store across requests and edits only in the `@automovie/compiler` session. Keep a prepared state, such as a simulation checkpoint, only as explicit data that its compiler service holds and passes to its readers. Give the store one owner, a size limit and a release. Hold at least as many entries as the inputs the caller alternates between.

Never hold a result anywhere else, such as a module-level cache, a `WeakMap` memo, a property attached to an input or a cache passed through parameters.

## Key

- Include every input that can change the result or its findings: values, units, frame, clock, seed, options and the version of the code.
- Leave out fields the calculation does not read.
- Compare inputs exactly within a process, including the sign of zero. Across runs, compare a cryptographic digest of all inputs.
- Never round an input or match it within a tolerance. The result would depend on which input came first.
- Record each live value the calculation reads, including a lookup that finds nothing. Reuse the result only while the same reads return equal values.
- Raise a version number kept by hand in the change that alters the output.

## Change an input

- Mark every dependent result as unchecked, and recompute one only when it is requested.
- Where a recomputed result, with its refusals and warnings, equals the stored one for its consumer, keep what that consumer derived from it.
- Copy a buffer that another owner can change before storing it or starting asynchronous work, or take over its ownership. Give a reader that changes a stored value its own copy.
- Replace a stored result only with a complete one whose inputs are still current. A refusal or a late result leaves the stored one in place.

## Test

- Repeat a request with equal inputs. Require the stored result without a recomputation.
- Change an input the result does not read. Require the result unchanged and nothing recomputed.
- Change each input the result reads, and the code version, one at a time. Require a recomputation.
- Change the input back. Require the original result.
- Refuse an edit. Require the earlier result to stay readable.

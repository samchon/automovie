# src/services/AutoMovieKinematicsWorkSharing.ts#AutoMovieKinematicsWorkSharing.carry

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[carrySolution](../../src/internal/least-work/carrySolution.ts) moves the corrections of a solved span onto another span that [shareSpans](../../src/internal/least-work/shareSpans.ts) named its copy. It maps roots by the motion of space and the symmetry of the rig, coordinates by the factors of that symmetry, and times by the delay and pace. It reads bodies, links and symmetries by number and has no branch for a motion, action, character or rig.

It refuses a body that the copy does not name, a holder that changes inside the copied interval and a pace that loses information. [sharedSolves](../../src/internal/span-correcting/sharedSolves.ts) is the caller in production. It gives nothing for a refused copy, and [correctSpans](../../src/internal/span-correcting/correctSpans.ts) then solves the span by itself.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. `sharedSolves` calls `carrySolution` only for a span that is a copy and whose source met all it was asked. A refused body returns before its curves are mapped.
- Direct calculation: reviewed and applied. Each coefficient is multiplied by one factor and each time goes through one affine map.
- Solving: reviewed and not applicable. No unknown remains, because the source span is solved already.
- Decomposition: reviewed and applied. Each body maps by itself. The holder of a root needs the image of the body that carries it.
- Bounds: reviewed and applied. Every time, coefficient, terminal value and rise must return to its original number under the inverse factor. One that does not refuses the whole copy.
- Simplification: reviewed and applied. The factor of a coordinate and the powers of the pace are applied in one pass.
- Approximation: reviewed and applied. Nothing is fitted or interpolated. [mapRootCurve](../../src/internal/least-work/mapRootCurve.ts) turns the coefficients of a root by unit quaternions, so each result is off by a few roundings of the length of its vector. The next check of `correctSpans` measures the whole movement with the copy in it, like after a solve. A copy that misses there is solved as its own span, because `sharedSolves` takes no copy for a span that has a history.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`sharedSolves` prepares the images of rigs and the index of pieces once per round, at the first copy, and passes both to every further one. The public operation prepares its own for a single call. Neither keeps a global cache.

`correctSpans` keeps the work of a finished span in later rounds and does not carry it again. The written motion holds the carried curves, so playback neither carries nor solves.

- satisfied: true

# src/services/AutoMovieKinematicsWorkSharing.ts#AutoMovieKinematicsWorkSharing.share

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[shareSpans](../../src/internal/least-work/shareSpans.ts) finds spans whose answers follow from one another by a shift in time, a motion of space or a symmetry of the rig. [prepareProblemContent](../../src/internal/least-work/prepareProblemContent.ts) writes what each span reads without its place, time, names and side. Equal texts share one answer. No branch names a motion, action, character or rig, and nothing is solved.

[imageValue](../../src/internal/least-work/imageValue.ts) applies a signed coordinate factor to nonzero values and preserves the declared sign of a zero. [writeRigContent](../../src/internal/least-work/writeRigContent.ts), [writeMotionContent](../../src/internal/least-work/writeMotionContent.ts) and [writeStatementContent](../../src/internal/least-work/writeStatementContent.ts) use this rule for coordinate data.

A span that reads a number which an overlapping span is about to change stands alone. So does one that rests on a balance or on the distance to what is near. What stands near a copy is not compared, and the check of the whole movement decides there.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Fewer than two spans return at once. A span whose form no other span has is never written.
- Direct calculation: reviewed and applied. The motion of space, the delay and the pace of a copy follow from the frames and intervals of both spans.
- Solving: reviewed and not applicable. The operation compares problems and solves none.
- Decomposition: reviewed and applied. `excludeWaiting` keeps, for each number, the two latest ends with different openings. This is enough to find an overlapping span with another opening.
- Bounds: reviewed and applied. The ends, the violated interval and every solving second must map onto the copy and back to the same number. A pair that fails stays apart.
- Simplification: reviewed and applied. Forms are counted before any text is written, and the last span of a form is not written through its symmetries. No timing exists for the present source.
- Approximation: reviewed and not applicable. No curve is fitted. [problemValue](../../src/internal/least-work/problemValue.ts) writes each number without rounding, and texts must be equal. Turning a problem into its frame rounds, so two equal problems can miss each other. That costs a solve and no accuracy.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call shares the images of rigs, the numbers of rigs, the movement index and the span index across its spans. It keeps no global cache. [sharedSolves](../../src/internal/span-correcting/sharedSolves.ts) asks once per round and does not ask at all with fewer than two spans that can share.

[shareSpans](../../src/internal/least-work/shareSpans.ts) compares the current arguments on each call. The result depends on the content writers and the ordering of eligible spans. Spans are shared before the motion is written. Playback does not come here.

- satisfied: true

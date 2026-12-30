# src/services/AutoMovieKinematicsWorkSharing.ts#AutoMovieKinematicsWorkSharing.carry

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Transfers a solved span's coordinate and root corrections onto an equivalent or mirror-symmetric target span (including pace scaling when time-independent), refusing corrections that reference bodies outside the target copy (`src/internal/least-work/carrySolution.ts`). Contains no motion-, action-, character-, or rig-specific branches. Delegates piece indexing to `indexPiecesByBody`, symmetry transforms to `prepareImages`, and curve scaling/mirroring to internal curve helpers. Exercised across 10 cases in `src/services/AutoMovieKinematicsWorkSharing.test.ts` (repeated spans, balance/clearance misses, identical performers across place/time/order, bilateral body symmetry, slower time-independent pass, symmetry gating, 1 mm link difference, read-write interference, unknown-body refusal, and single-pass `carry` work-count/pace edit-restore parity; previously passed `10/10`, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Refuses incompatible corrections early before transforming curves and skips pose solving, path solving, and physics simulation completely by carrying the donor solution directly (`AutoMovieKinematicsWorkSharing.test.ts` previously passed `10/10`).
- Direct calculation: reviewed and applied. Transforms donor root and coordinate curves algebraically via frame/symmetry maps and pace scaling (`paceScales`) with zero re-solving.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `carry` (its purpose is to eliminate duplicate solves).
- Decomposition: reviewed and applied. Pre-indexes target pieces (`indexPiecesByBody`) and `paceScales`, then transforms each body's root and coordinate corrections independently.
- Bounds: reviewed and applied. Refuses any correction naming a body outside the target span copy (`a correction of a body that the copy does not name is refused`).
- Simplification: reviewed and applied. `src/internal/least-work/carrySolution.ts` populates `images` and `bodyMap` in one plain loop, fuses `factor` scaling into `later(curve, factor)` in a single `Float64Array` pass (`AutoMovieKinematicsWorkSharing.test.ts` proves `mapCalls === 0` and `coeffReads === 4` with zero intermediate `Float64Array.map` clones, previously passed `10/10`), and accepts optional shared `imageOf` and `piecesByBody` reused across carried spans in `sharedSolves.ts`.
- Approximation: reviewed and not applicable. Exact rigid-frame, bilateral mirror, and affine time-scaling transformation of donor curves.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Directly implements cross-span solution reuse (identical performers, repeated intervals, slower time-independent spans, and bilateral symmetry), shares `prepareImages()` and `indexPiecesByBody(pieces)` lazily across carried spans inside `sharedSolves.ts` without global caches or `WeakMap`, performs zero playback solves, and verifies single-pass scaling (`mapCalls === 0`, `coeffReads === 4`) and pace edit/restore parity in `AutoMovieKinematicsWorkSharing.test.ts` (`10/10` previously passed).

- satisfied: true

# src/services/AutoMovieKinematicsWorkSharing.ts#AutoMovieKinematicsWorkSharing.share

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Groups equivalent spans across a staging (matching rig shape, read links, constraints, bilateral symmetries, and time-scale invariance while isolating spans that read what another span is about to mutate) so each unique problem is solved once and carried to its peers (`src/internal/least-work/shareSpans.ts`). Contains no motion-, action-, character-, or rig-specific branches. Delegates form classification to `formOf`, frame selection to `chooseProblemFrame`, and content hashing/matching to `prepareProblemContent`. Exercised across all 10 cases in `src/services/AutoMovieKinematicsWorkSharing.test.ts` (previously passed `10/10`, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns `own` immediately when `spans.length < 2`, runs a cheap two-pass form count (`formOf` -> `repeated` set) so unique spans skip `movementIndex`, `chooseProblemFrame`, and `prepareProblemContent` entirely, and skips symmetry image generation for the last occurrence of a repeated form (`last.get(form) === number`, exercised in `only a span with a later one of its form is shown through the symmetries of its rig`, previously passed `10/10`).
- Direct calculation: reviewed and applied. Performs structural canonicalization and exact equivalence matching with zero pose solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `share`.
- Decomposition: reviewed and applied. Isolates spans whose reads overlap another span's writes (`a span that reads what another one is about to change stands alone`) and ignores unread links (`one link that is longer by a millimetre is another problem, and one that is not read is none`).
- Bounds: reviewed and applied. Uses exact geometric/tolerance canonicalization so even a 1 mm difference on a read link splits problems rather than falsely sharing them.
- Simplification: reviewed and applied. Two-pass form filter (`repeated` set) plus `last.get(form) === number` cutoff eliminates canonicalization and symmetry-image work on all unique and trailing spans (`AutoMovieKinematicsWorkSharing.test.ts` previously passed `10/10`).
- Approximation: reviewed and not applicable. Exact structural equivalence matching; non-matching spans remain independent and solve normally.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Drives cross-span reuse across identical performers, repeated actions, and symmetric limbs with zero global caches or `WeakMap`, requiring zero playback solves and ensuring unique and trailing spans pay no symmetry-image or content-canonicalization cost (`AutoMovieKinematicsWorkSharing.test.ts` previously passed `10/10`, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

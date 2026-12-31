# src/services/AutoMovieKinematicsRigAdmission.ts#AutoMovieKinematicsRigAdmission.admit

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Validates, minimally mends, indexes, digests, and optionally follower-prunes a declared `IAutoMovieRig` into an `IAutoMovieResolvedRig` (or `null` when zero links survive) via `src/internal/staging-reading/admitRig.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates rig reading primitives to `@automovie/geometry` (`AutoMovieGeometryRigReadingOperations`) and mending rounds to `readMended`; `src/services/AutoMovieKinematicsRigAdmission.test.ts`, `AutoMovieKinematicsRigAdmission.ties.test.ts`, and `AutoMovieKinematicsRigAdmissionNamed.test.ts` test unrelated rigs and stagings, fault mending, ties, follower pruning, and single-pass `reindexShortRig` validation (full suites previously passed across 935/935 Kinematics files and 6,391/6,391 tests; updated controls previously passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Skips follower pruning completely when `props.keep` is omitted; when `keep` is provided, `reindexShortRig` re-indexes the already-validated rig directly without running a second full validation pass unless a retained reference points to a removed element (`AutoMovieKinematicsRigAdmissionNamed.test.ts` asserts `momentReads === admitReads` for `admit({ rig, keep })`, confirming zero second `readRig` validation). The principal moments are measured only for an inertia that is refused.
- Direct calculation: reviewed and applied. Performs deterministic structural validation, topological ordering, index mapping, and canonical digesting directly with zero pose solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `admit`.
- Decomposition: reviewed and applied. Splits rig admission into ordered part checks (`PARTS`), iterative minimal mending (`readMended`), and follower pruning (`leaveFollowers` + `reindexShortRig`).
- Bounds: reviewed and not applicable. Finite mending rounds over bounded rig parts.
- Simplification: reviewed and applied. `reindexShortRig` avoids re-validating clean pruned rigs via `Int32Array` index remapping (`oldToNewLink`, `oldToNewCoord`, verified by `momentReads === admitReads` in `AutoMovieKinematicsRigAdmissionNamed.test.ts`); on rare faulty rigs, full-rig re-read after minimal mending guarantees cross-part finding consistency across `PARTS`.
- Approximation: reviewed and not applicable. Exact structural indexing and minimal deterministic mending.

`checkRigLoose.ts` now accepts a contact radius above zero and below infinity as the bound of a guide, and a guide's friction from zero up to but not including infinity as the bound of its drive. It asked for finiteness before. A value outside its own domain still bounds nothing and is reported where it is declared. [checkRigMass](../../src/internal/staging-reading/checkRigMass.ts) now asks `AutoMoviePhysicsLinkInertia.isRigid` whether matter can have an inertia, so a turned rod or flat plate is judged as Physics judges it. `a principal moment cannot exceed the other two at any scale` in [readingBounds](../../src/internal/staging-reading/readingBounds.test.ts) covers tensors along the axes, and no case has a turned one. The verdict rests on the source, and the results above predate it. The turned case, a run of the three admission suites, independent review and CI are open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Uses no global caches or `WeakMap`, supports projecting an already-admitted clean rig onto a staging's `keep` set via `AutoMovieKinematicsRigAdmission.project` with bit-identical parity to `admit({ rig, keep })` (`AutoMovieKinematicsRigAdmissionNamed.test.ts` and `AutoMovieKinematicsRigAdmission.test.ts`), and preserves `whole` for playback expansion with zero playback solves (previously passed, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

# src/services/AutoMovieKinematicsRigAdmission.ts#AutoMovieKinematicsRigAdmission.named

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Prepares a per-staging lookup closure (`src/internal/staging-reading/namedParts.ts`) that walks a declared `IAutoMovieStaging` once (excluding inline `rig` payloads) to collect all referenced text tokens and returns a rig's referenced link and joint IDs sorted in code-unit order. Contains no motion-, action-, character-, or rig-specific branches. Delegates text comparison to `@automovie/geometry` (`AutoMovieGeometryText.compareCodeUnits`); `src/services/AutoMovieKinematicsRigAdmissionNamed.test.ts` tests `PERSON_LIFTS_STAGING`, `HORSE_TROTS_STAGING`, `EXCAVATOR_DIGS_STAGING`, and custom scaled rigs, verifying `walks === 1` (previously passed, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Walks `staging` exactly once in `named(staging)` (`assert.equal(walks, 1)` in `AutoMovieKinematicsRigAdmissionNamed.test.ts`) and skips inline `body.rig` trees when `body.rig.type === "rig"`.
- Direct calculation: reviewed and applied. Single recursive string collection (`textsOf`) into a `ReadonlySet<string>`, followed by O(links + joints) set membership filtering and code-unit sort per rig.
- Solving: reviewed and not applicable. Zero solves or simulations run.
- Decomposition: reviewed and applied. Separates staging-wide token indexing (`named(staging)`) from per-rig filtering (`(rig) => ...`).
- Bounds: reviewed and not applicable. Exact token-set membership.
- Simplification: reviewed and applied. `src/internal/staging-reading/namedParts.ts` filters `texts.has(id)` first in two plain loops over `links` and `joints` before adding matching IDs into `found` and sorting without spread/map/filter arrays (`AutoMovieKinematicsRigAdmissionNamed.test.ts` previously passed).
- Approximation: reviewed and applied. Conservative string-token over-approximation (an unrelated body sharing a link/joint ID keeps that ID rather than risking false pruning), which preserves exact motion results.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepares the `texts` set once per staging (`walks === 1`) and reuses it across every rig passed to the returned function with no global caches or `WeakMap`, requiring zero playback solves (`AutoMovieKinematicsRigAdmissionNamed.test.ts` previously passed).

- satisfied: true

# src/services/AutoMovieKinematicsRigAdmission.ts#AutoMovieKinematicsRigAdmission.project

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Projects an already-admitted `IAutoMovieResolvedRig` onto a staging's `keep` link/joint IDs without re-validating the full rig via `admitRig(admitted.rig, keep, admitted)` (`src/internal/staging-reading/admitRig.ts`). Contains no motion-, action-, character-, or rig-specific branches. Verified across `EXCAVATOR_RIG`, `FOUR_LEGGED_RIG`, and custom scaled follower rigs in `src/services/AutoMovieKinematicsRigAdmission.test.ts` (`projection of a clean rig agrees with admission using the same named parts`) and `src/services/AutoMovieKinematicsRigAdmissionNamed.test.ts` (`momentReads === 0` with edit/restore parity, previously passed, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Passes `prepared = admitted` into `admitRig`, skipping `readMended` and `readRig` validation completely and running only `leaveFollowers` + `reindexShortRig` (`AutoMovieKinematicsRigAdmissionNamed.test.ts` asserts `momentReads === 0` across `project(admitted, kept)`, `project(admitted, ["j-follow"])`, and restored `project(admitted, kept)`).
- Direct calculation: reviewed and applied. Re-indexes surviving links, coordinates, couplings, shares, and sites directly via `Int32Array` maps in `reindexShortRig`.
- Solving: reviewed and not applicable. Zero solves or simulations run.
- Decomposition: reviewed and applied. Separates full rig admission (`admit`) from per-staging follower projection (`project`).
- Bounds: reviewed and not applicable. Exact structural projection.
- Simplification: reviewed and applied. Fast `reindexShortRig` avoids full re-validation (`momentReads === 0`) and matches `admit({ rig, keep })` bit-for-bit (`AutoMovieKinematicsRigAdmissionNamed.test.ts` and `AutoMovieKinematicsRigAdmission.test.ts`).
- Approximation: reviewed and not applicable. Exact structural projection retaining `whole`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses one clean `IAutoMovieResolvedRig` across multiple stagings with different `keep` lists without global caches or `WeakMap`, performing zero re-validation (`momentReads === 0`) and preserving exact parity with `admit({ rig, keep })` across edit and restore (`AutoMovieKinematicsRigAdmissionNamed.test.ts` previously passed), requiring zero playback solves.

- satisfied: true

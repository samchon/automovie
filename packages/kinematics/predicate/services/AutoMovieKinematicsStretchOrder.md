# src/services/AutoMovieKinematicsStretchOrder.ts#AutoMovieKinematicsStretchOrder.bind

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/services/AutoMovieKinematicsStretchOrder.test.ts#a bound stretch order follows the current reads through a change and its undo` compares direct and bound steps after a change and restoration. Four clock settings with shallow staging copies must also observe fewer statement accesses through the binding.

Binds `orderStretches` to a closure-scoped cache keyed by `reads` (`src/internal/solve-order/bindStretches.ts`) so repeated ordering queries during a leg reuse one prepared `prepareSets` dependency structure across schedule updates on both identical and structurally equal shallow-cloned stagings. Contains no motion-, action-, character-, or rig-specific branches. Delegates set preparation to `prepareSets` and ordering to `orderStretches`. Previously checked in `src/services/AutoMovieKinematicsStretchOrder.test.ts` (`a bound stretch order follows the current reads through a change and its undo` plus `bind()` vs plain `order()` `reads.statements` work-count proof across shallow-cloned staging schedule updates; the full suite previously passed across 935/935 Kinematics files and 6,391/6,391 tests, and expanded work-count controls passed 24 earlier checks).

The [binding](../../src/internal/solve-order/bindStretches.ts) now supplies a [partition](../../src/internal/movement-plan/partStaging.ts) to the same orderer. An edit to the starting frame or the presence of global clearance can change the set of bodies reached despite unchanged statement identities. The historical [public cases](../../src/services/AutoMovieKinematicsStretchOrder.test.ts) predate these dependencies. Their current ownership and work controls remain unverified.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Lazily calls `prepareSets(staging, reads)` only on the first invocation for a `reads` key or when `!isSame(prepared.staging, staging)`, avoiding repeated `reads` scans across schedule updates (`AutoMovieKinematicsStretchOrder.test.ts` proves `bind()` skips `reads.statements` rescans vs plain `order()` across shallow-cloned staging updates, previously passed).
- Direct calculation: reviewed and applied. [isSame](../../src/internal/solve-order/bindStretches.ts) accepts an unchanged staging immediately. Otherwise it checks clearance presence, body and statement counts, rig identity, fixed roots, start frames and the fields in `isSaid`. The comparison takes at most one pass through each list.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `bind`.
- Decomposition: reviewed and applied. Separates per-staging read indexing (`prepareSets`) from per-window stretch ordering (`orderStretches`).
- Bounds: reviewed and applied. A reads key retains a single current preparation. A failed comparison replaces it. Repeated sets in that preparation use their ordered statement numbers. Schedule seconds, contact arrivals and the named cut are read again on each call.
- Simplification: reviewed and applied. Caches prepared sets in closure scope keyed by `reads` and recognizes structurally unchanged shallow-cloned stagings (`isSame`/`isSaid`) without recomputing `prepareSets` (previously checked).
- Approximation: reviewed and not applicable. Exact graph binding.

Binding alone builds zero partitions. Four calls with unchanged reads and a shallow copy of the same declarations enter [prepareSets](../../src/internal/solve-order/prepareSets.ts) once through this closure and four times through direct [order](../../src/services/AutoMovieKinematicsStretchOrder.ts). That is a source count. [The four-clock control](../../src/services/AutoMovieKinematicsStretchOrder.test.ts) compares the actual steps and the number of reads of `statements`. The changed partition and sparse cycle labels need current results and independent review. No checks ran in this assignment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `prepareSets` across repeated schedule updates on identical and shallow-cloned stagings via closure-scoped `Map<IAutoMovieResolvedReads, IPrepared>` with no global caches or `WeakMap`, requiring zero playback solves; `src/services/AutoMovieKinematicsStretchOrder.test.ts` verifies `reads.statements` work-count reuse and edit/undo parity (previously passed, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

The [current binding](../../src/internal/solve-order/bindStretches.ts) prepares no movement curves. It passes the cached declaration data to [orderStretches](../../src/internal/solve-order/orderStretches.ts), which rebuilds the schedule-dependent pieces and predecessor lists. The earlier work counts do not establish fresh and bound parity after a start-frame edit, a clearance change and undo. That comparison and the absence of playback work remain unverified on the changed code.

- satisfied: false

# src/services/AutoMovieKinematicsStretchOrder.ts#AutoMovieKinematicsStretchOrder.order

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/services/AutoMovieKinematicsStretchOrder.test.ts#a held future target orders an independent flight without reversing a causal dependency` requires the target's complete three-second stretch before its reader, preserves the reverse causal edge when present and compares opposing previews against the order without either preview.

Orders the bodies and active stretches of a staging from `begin` by causal dependencies (target arrivals, mutual contacts, free contacts, pushes, loose bodies, trailing joints, and carried bodies) via `src/internal/solve-order/orderStretches.ts` and `prepareSets`. Contains no motion-, action-, character-, or rig-specific branches. Exercised across 17 cases in `src/services/AutoMovieKinematicsStretchOrder.test.ts` and `#8362` `src/internal/solve-order/prepareSolvePlan.test.ts`. Earlier Kinematics checks passed across 935/935 files and 6,391/6,391 tests. Local results included 24 passed.

[The current orderer](../../src/internal/solve-order/orderStretches.ts) consumes the component readings and [open waits](../../src/internal/solve-order/waitForContacts.ts) before ordering pieces. It still receives a whole staging. Confirming coverage of every live interval and all request predecessors after partitioning needs fresh [public ordering](../../src/services/AutoMovieKinematicsStretchOrder.test.ts) and [step consumer](../../src/internal/leg-solving/settleKept.test.ts) results. The historical counts above predate the change.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

In earlier testing, a goal on a separate body could make an overlapping relation enter another active set. Kinematics ordered the entire staging at every start and end. Both the [direct service](../../src/services/AutoMovieKinematicsStretchOrder.ts) and [bound service](../../src/internal/solve-order/bindStretches.ts) now pass [prepared components](../../src/internal/solve-order/prepareSets.ts) to [orderStretches](../../src/internal/solve-order/orderStretches.ts).

[partStaging](../../src/internal/movement-plan/partStaging.ts) follows body starts, frame owners, named statements, sets, mass, carried bodies and changes. Global clearance connects its solid owners. A loose rig without a separating bound conservatively joins the bodies. [findBodyReadings](../../src/internal/solve-order/findBodyReadings.ts) keeps starts, influences and advances separate, sweeps components with equal cuts together, and still evaluates open contact waits across the staging. [activeSets](../../src/internal/solve-order/activeSets.ts) uses original statement numbers for late starts and output. A one-body group needs no ordinary cross-body edges. A loose request that names it as a reader or a future holder still needs its movers.

For N isolated bodies with one local goal each, no contacts and no requests, the component sweep sends zero statements to [readSet](../../src/internal/solve-order/readSet.ts). With N independent two-body relations on distinct positive intervals and no late starts, each relation alone gives a start, interior and end with the same active key. That gives N distinct set reads, each opening at most two bodies. A common interval instead gives one key with all N relations. For 2N such pairs the corresponding counts are 2N and one. These are source counts of distinct keys. Preparing components and reading declarations still cost work. [The binding](../../src/internal/solve-order/bindStretches.ts) also compares start frames and the presence of global clearance before sharing this partition.

For B bodies and R readers with a cross-body edge, [readSet](../../src/internal/solve-order/readSet.ts) creates R adjacency sets instead of B. It labels at most R nodes and skips the local cycle calculation for R below two. A node with no outgoing edge cannot return to another node. Edges to such a node remain in the ordered readings and participate in the final, global dependency graph. A held value and a contact use the same local cycle decision.

- Demand: reviewed and applied. `src/internal/solve-order/findBodyReadings.ts` reads starts, influences, additions, active sets and loose requests. `orderStretches.ts` clips lives at `begin` after collecting those dependencies. A finished body contributes zero pieces. An independent live body contributes one. With no open contact, `waitForContacts.ts` returns before any arrival lookup. `src/internal/leg-solving/orderRequests.ts` makes zero additional ordering calls without a loose group and one otherwise.
- Direct calculation: reviewed and applied. `prepareSets.ts` indexes the active statement numbers. `findBodyReadings.addKept` follows `keptUnknowns.ts` to the free roots and joints of a held frame. A future goal can read a moving tip even when its root is fixed. A loose request names the moment of the held value separately from the goal interval. Neither lookup samples a trajectory.
- Solving: reviewed and inapplicable. The schedule supplies the seconds. An open contact gives its latest possible arrival to the ordering pass. Finding the actual arrival, solving poses and simulating a loose body belong to later passes.
- Decomposition: reviewed and applied. `orderStretches.labelBodies` includes contact goers and their dependents when calling Geometry's `Dependency.couple`. A preview edge inside a cycle is removed before relabelling. Ordinary causal edges remain. `cutBodies.ts` splits cyclic groups with nonmutual reads. `orderRings.ts` groups mutually dependent pieces, selects the least available slot and returns sorted predecessor numbers for `neededSteps.ts`.
- Bounds: reviewed and applied. Only a new body's first piece owns its start. At an internal cut the incoming piece owns the instant. `prepareStretchPieces.ts` searches the ordered ends and checks that the selected piece owns the start side. Ordinary reads beyond the last end return no piece. Only a contact wait extends the last target to the arrival bound. `waitForContacts` refuses a new edge if the target already depends on the reader.
- Simplification: reviewed and applied. The previous plain and bound paths built a per-body index and then rebuilt it for open contacts. Both now pass the same index from `orderStretches` into `waitForContacts`. For P pieces this removes P additional insertions and one map when contacts are open. The predecessor loop also skips one suffix copy per body or request. For m positive target pieces, selecting the last one used up to m visits for an ordinary read and 2m for a contact. Binary search needs at most ceil(log₂ m) end comparisons and one ownership check. These are source counts. Traversal of the reader's own pieces and cycle checks remain.
- Approximation: reviewed and inapplicable. The index compares the supplied seconds directly. `firstMoments` retains the named begin when several moments coincide and otherwise takes the first moment at the cut. No fitting, time rounding or interpolation enters the ordering decision.

The original ordering excluded all future holds. In the moving target control, the target travelled at 0.1 m/s and the earlier reach missed by 0.100 m and 0.125 m for holds at 1 s and 1.25 s. The preview had only the stationary base. `findBodyReadings` now names the future target as a dependency and `orderStretches` removes provisional dependencies inside a cycle. A free target can finish first without duplicating its flight. A subsequent check passed two independent flight controls in `settleKept.test.ts`, but failed two goal-driven previews. The later cycle handling, corrected writer check and public consumer results still require verification and independent review.

In `src/services/AutoMovieKinematicsStretchOrder.test.ts` the future-target case asks for the flight before its reader, the reverse causal order when the flight itself depends on that reader, and independent steps for two opposing previews. Other public cases cover the named begin, mutual contacts and loose runs. `src/internal/solve-order/waitForContacts.test.ts` selects the first target piece at 2 s and the second at 3 s and 9 s, including a wait beyond the target's end. Its direct entry constructs the index only for nonempty waits. The shared index, visit counts, preview cycles and downstream `settleKept` results await same-revision checks and independent review. No checks ran for this change.

[The public ordering cases](../../src/services/AutoMovieKinematicsStretchOrder.test.ts), [contact ownership](../../src/internal/solve-order/waitForContacts.test.ts), [request reordering](../../src/internal/leg-solving/orderRequests.ts) and [future reads](../../src/internal/leg-solving/settleKept.test.ts) are the controls for this change. Equality with a fresh schedule after editing a start, clearance or clock, measured counts for N and 2N, coincident late starts, open contacts and the two mirrored flight chains remain unverified. The implementation assignment excluded running checks and independent review remains open.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Delegates read-set preparation to `prepareSets` and graph ordering cleanly with no global caches or `WeakMap`, pairs with `AutoMovieKinematicsStretchOrder.bind` for repeated schedule updates (`bind()` vs plain `order()` `reads.statements` proof and edit/undo parity in `AutoMovieKinematicsStretchOrder.test.ts`, previously passed), and requires zero playback solves.

[Direct order](../../src/services/AutoMovieKinematicsStretchOrder.ts) creates one preparation per request. [findBodyReadings](../../src/internal/solve-order/findBodyReadings.ts) and each contact wait share its active set reader. [orderStretches](../../src/internal/solve-order/orderStretches.ts) passes one chronological index to [waitForContacts](../../src/internal/solve-order/waitForContacts.ts). Only a standalone contact call without a supplied index builds its own for nonempty waits. Fresh and bound results for the new component boundaries, cut ownership, edit and undo, and playback counts have no run on this revision.

- satisfied: false

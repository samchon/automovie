# src/services/AutoMovieKinematicsHolderReading.ts#AutoMovieKinematicsHolderReading.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Determines for every body and every phase in which it exists which single rigid link-owning relation (or `-1` for world) holds its root curve, plus the rising list of all relations that partially or wholly place it (`src/internal/staged-motion/readHolders.ts`). General across unrelated rigs and multi-body contact graphs (`PERSON_LIFTS_STAGING`, `EXCAVATOR_DIGS_STAGING`, `GROUND_RIG`, `TWO_LEGGED_RIG`, `FOUR_LEGGED_RIG`, multi-body rings, horses on barges in `src/services/AutoMovieKinematicsHolderReading.test.ts`), with no motion-, action-, character-, or rig-specific branches. Delegates relation leadership shares and cycle-free leader selection to `src/internal/solve-order/` (`relationShares`, `wholeLeaders`) and performs zero pose solves. Earlier checks passed (935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Emits holder entries only for phases inside each body's existence span (`spanOf`), omitting non-existent bodies (`a body that holds itself or that nothing touches is in the world, and one that does not exist is left out`), and scales linearly in phase reads from `N = 8` to `2N = 16` relations (`read scales linearly across N=8 vs 2N=16 relations and preserves edit/restore parity`, previously passed).
- Direct calculation: reviewed and applied. Resolves leadership shares and rigid link checks directly from resolved statements and phase intervals without poses or curves.
- Solving: reviewed and not applicable. Graph leadership resolution only; no pose solve or dynamics simulation runs.
- Decomposition: reviewed and applied. Evaluates each phase independently (`holdPhase`) and groups outputs in body order then phase order.
- Bounds: reviewed and applied. Breaks leadership rings deterministically (`in a ring of bodies that lead each other the last one is in the world`) and forces non-rigid/world leaders (`loose`, `derived`, body `-1`) or fixed bodies to `-1`.
- Simplification: reviewed and applied. `src/internal/staged-motion/readHolders.ts` `holdPhase` checks whether `rows` is already sorted by `relation` before copying and sorting. Exposing optional `shares` on public `AutoMovieKinematicsHolderReading.read` was reviewed and rejected because `prepareWriting.ts:34` already calls internal `readHolders(staging, schedule, shares)` directly when shares are precomputed, whereas all other monorepo callers (`prepareCheck.ts`, `prepareGraph.ts`, `readSupports.ts`, `restageTimed.ts`, `listCarriers.ts`, `setTimes.ts`) have no precomputed `shares`.
- Approximation: reviewed and not applicable. Exact discrete graph ownership calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Single source of truth for root-curve holder assignment across laying, joining, and writing (`a horse on a barge that turns, and the bucket on its neck, keep their distances with one constant piece each` verifies constant-piece held playback), uses no global cache or `WeakMap`, requires zero playback solves, scales linearly across `N = 8` vs `2N = 16` relations, and preserves exact edit/restore parity (`AutoMovieKinematicsHolderReading.test.ts`, previously passed).

- satisfied: true

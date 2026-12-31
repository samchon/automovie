# src/services/AutoMovieKinematicsHolderReading.ts#AutoMovieKinematicsHolderReading.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Determines for every body and every phase in which it exists which single rigid link-owning relation (or `-1` for world) holds its root curve, plus the rising list of all relations that partially or wholly place it (`src/internal/staged-motion/readHolders.ts`, which joins the lists that `src/internal/staged-motion/holdBodies.ts` makes for each body). General across unrelated rigs and multi-body contact graphs, with no motion-, action-, character-, or rig-specific branches. Delegates relation leadership shares and cycle-free leader selection to `src/internal/solve-order/` (`relationShares`, `wholeLeaders`) and performs zero pose solves.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Emits holder entries only for phases inside each body's existence span (`spanOf`), omitting non-existent bodies. The phases follow each other in time, so [holdBodies](../../src/internal/staged-motion/holdBodies.ts) finds the first one of a body by halving and stops behind its last one. For B bodies and P phases that is O(B log P) reads and one for each entry, where every body went through all P before.
- Direct calculation: reviewed and applied. Resolves leadership shares and rigid link checks directly from resolved statements and phase intervals without poses or curves.
- Solving: reviewed and not applicable. Graph leadership resolution only; no pose solve or dynamics simulation runs.
- Decomposition: reviewed and applied. Evaluates each phase independently (`holdPhase`) and groups outputs in body order then phase order.
- Bounds: reviewed and applied. Breaks leadership rings deterministically and forces non-rigid/world leaders (`loose`, `derived`, body `-1`) or fixed bodies to `-1`.
- Simplification: reviewed and applied. `holdPhase` in `src/internal/staged-motion/holdBodies.ts` checks whether `rows` is already sorted by `relation` before copying and sorting. Optional `shares` on the public `AutoMovieKinematicsHolderReading.read` were reviewed and rejected. The writer has them already, and [prepareWriting](../../src/internal/staged-motion/prepareWriting.ts) hands them to `holdBodies` itself. For everyone else they would be a second input that has to agree with the first.
- Approximation: reviewed and not applicable. Exact discrete graph ownership calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Single source of truth for root-curve holder assignment across laying, joining, and writing, uses no global cache or `WeakMap`, requires zero playback solves.

- satisfied: true

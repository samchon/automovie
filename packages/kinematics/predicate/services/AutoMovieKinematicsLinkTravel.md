# src/services/AutoMovieKinematicsLinkTravel.ts#AutoMovieKinematicsLinkTravel.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the curves and holders of a motion and the link tree of each rig. The call path has 258 declarations in 142 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The covered-way total variation and cubic root bounds cite de Boor (2001), Ch. IV via `@reference` in `packages/kinematics/src/internal/staged-motion/wayOver.ts` (`2c5dbc15ba`) and `packages/geometry/src/internal/cubic-piece/cubicTravel.ts` (`a89d772a9c`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. It keeps nothing between calls, its results and findings follow the order of its inputs, and what it cannot use is told as a finding or refusal, as its own tests named in the promise section show.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsLinkTravel.test.ts` (11 cases), `packages/kinematics/src/services/AutoMovieKinematicsMotionWriting.parted.test.ts` (5 cases). They vary unlike rigs, curves that repeat, a 600 m drive with a 10 mm gap and the order of questions; a body without one known way is left out with its place. Call path and tests are unchanged since d7d2963f66 at 89e1166bbc; its unit (engine) kinematics run passed 1,801 of 1,802, the one failure being an internal test of reportPairs.

- satisfied: true

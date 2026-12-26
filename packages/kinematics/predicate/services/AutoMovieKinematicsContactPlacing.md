# src/services/AutoMovieKinematicsContactPlacing.ts#AutoMovieKinematicsContactPlacing.place

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the relations that rest (declaration), the carriers and reach of the rig and the ground of the scene. The call path has 809 declarations in 459 files of kinematics, physics and geometry.

A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk); `isOneLimb` in `packages/kinematics/src/internal/contact-placing/listTaken.ts` was renamed to `isOnOwnChain`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The reach bounds (`boundChain.ts`, `boundLength.ts`, `boundPair.ts`) cite Moore, Kearfott & Cloud (2009), Boyd & Vandenberghe (2004), and Murray, Li & Sastry (1994), and the planar nearest-place boundary selection (`nearestPlace.ts`) cites de Berg et al. (2008) via `@reference`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. It keeps nothing between calls, its results and findings follow the order of its inputs, and what it cannot use is told as a finding or refusal, as its own tests named in the promise section show.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsContactPlacing.test.ts` (15 cases). Since CI commit d7d2963f66, 2 files of the call path, such as `packages/kinematics/src/internal/solve-order/wholeLeaders.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

# src/services/AutoMovieKinematicsContactPlacing.ts#AutoMovieKinematicsContactPlacing.place

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the relations that rest (declaration), the carriers and reach of the rig and the ground of the scene. The call path has 809 declarations in 459 files of kinematics, physics and geometry.

The call path reaches the inner function `isOneLimb` (packages/kinematics/src/internal/contact-placing/listTaken.ts:76), whose name takes a body part; its rule is only chain and subtree membership. Repair: rename it for what it tests, such as `isOnOwnChain`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

The reach bounds (boundChain, boundPair) and the nearest-place choice compute geometric results and cite no published method. Repair: add @reference at that code.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. It keeps nothing between calls, its results and findings follow the order of its inputs, and what it cannot use is told as a finding or refusal, as its own tests named in the promise section show.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsContactPlacing.test.ts` (15 cases). Since CI commit d7d2963f66, 2 files of the call path, such as `packages/kinematics/src/internal/solve-order/wholeLeaders.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

# src/services/AutoMovieKinematicsRigAdmission.ts#AutoMovieKinematicsRigAdmission.named

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by one declared rig and the ids that the staging names. The call path has 6 declarations in 5 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: collects the link and joint ids that the staging names and sorts them. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsRigAdmissionNamed.test.ts` (1 case). Verifies `named` across unrelated rigs (`person`, `horse`, `excavator`, scaled custom follower rigs at `0.05` and `25`) and confirms `admit({ rig, keep: named(...) })` prunes unnamed massless followers; verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsRigAdmission.ts#AutoMovieKinematicsRigAdmission.admit

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by one declared rig and the ids that the staging names. The call path has 397 declarations in 223 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Validates rig topology, inertia, eigenvalues, couplings, ball borders, and comfort-slope convexity: inertia and spanning-forest ordering cite Drake (`layRigOut.ts`, `orderRigLinks.ts`, `ROUNDING.ts`), eigenvalues cite O. K. Smith, the rod law cites Norton (2020) (`packages/geometry/src/internal/rig-room/followRod.ts`, `a89d772a9c`), ball borders cite Todhunter (1886) and Grassia (1998) (`packages/geometry/src/internal/rig-room/{borderAround,holdSwing}.ts`, `1f2c8bae39`), and comfort-valley validation (`checkFreedom.ts`) is a direct nondecreasing-slope convexity check with zero crossing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. It keeps nothing between calls, its results and findings follow the order of its inputs, and what it cannot use is told as a finding or refusal, as its own tests named in the promise section show.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/internal/frame-reading/placeFrames.test.ts` (9 cases), `packages/kinematics/src/internal/frame-reading/placeProjected.test.ts` (4 cases), `packages/kinematics/src/internal/motion-measuring/sourceComfort.test.ts` (6 cases), `packages/kinematics/src/internal/staging-opening/adoptState.test.ts` (3 cases) and 17 more files. They vary five unlike rigs, a chain of 500 links, mirrored and random faults; a rig without a link gives no value and the reason is told. Call path and tests are unchanged since d7d2963f66 at 89e1166bbc; its unit (engine) kinematics run passed 1,801 of 1,802, the one failure being an internal test of reportPairs.

- satisfied: true

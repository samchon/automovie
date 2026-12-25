# src/services/AutoMovieKinematicsSurfacePreparing.ts#AutoMovieKinematicsSurfacePreparing.lines

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the solids and sites that a rig states. The call path has 415 declarations in 225 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The ground lines and ray trees prepare geometric searches whose construction cites no method at every step. Repair: add @reference.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

`AutoMovieKinematicsRigAdmission.admit` (`packages/kinematics/src/internal/staging-reading/checkMesh.ts` and `checkRigLinks.ts`) validates every solid (including zero-area open meshes, degenerate hulls, and `prepareSurfaceLine`/`prepareSurfaceGap` checks) and removes defective solids with findings before any admitted rig reaches `listLines`. Verified by `packages/kinematics/src/services/AutoMovieKinematicsSurfacePreparing.test.ts` (4 cases).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsSurfacePreparing.test.ts` (3 cases). Verifies `lines` and `gaps` parity against uncached preparation across unrelated shapes (cylinder, sphere, box, capsule), scales (`0.05`, `0.5`, `20`), and rotated orientations; verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsSurfacePreparing.ts#AutoMovieKinematicsSurfacePreparing.gaps

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the solids and sites that a rig states. The call path has 366 declarations in 203 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: selects the solids that sites name and prepares each with the public geometry gap preparer, whose methods are cited there. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

`AutoMovieKinematicsRigAdmission.admit` (`packages/kinematics/src/internal/staging-reading/checkMesh.ts` and `checkRigLinks.ts`) validates every solid with `prepareSurfaceGap` and removes defective solids with findings before any admitted rig reaches `listGaps`. Verified by `packages/kinematics/src/services/AutoMovieKinematicsSurfacePreparing.test.ts` (4 cases).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsSurfacePreparing.test.ts` (3 cases). Verifies `lines` and `gaps` parity against uncached preparation across unrelated shapes (cylinder, sphere, box, capsule), scales (`0.05`, `0.5`, `20`), and rotated orientations; verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsSurfacePreparing.ts#AutoMovieKinematicsSurfacePreparing.ISurfaces.lines

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the solids of one rig. A scan of the identifiers in the call path for action, body-part and object words found none beyond mechanism and geometry terms.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The kinematics implementation (`holdLines`, `listLines`) prepares ground lines and ray trees whose construction cites no method at every step. Repair: add @reference.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

`AutoMovieKinematicsRigAdmission.admit` (`packages/kinematics/src/internal/staging-reading/checkMesh.ts` and `checkRigLinks.ts`) validates every solid with `prepareSurfaceLine` and removes defective solids with findings before any admitted rig reaches `holdLines`/`listLines`. Verified by `packages/kinematics/src/services/AutoMovieKinematicsSurfacePreparing.test.ts` (4 cases).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`packages/kinematics/src/services/AutoMovieKinematicsSurfacePreparing.test.ts` (3 cases) verifies cached `ISurfaces.lines` and `ISurfaces.gaps` parity across unrelated shapes (cylinder, sphere, box, capsule), scales (`0.05`, `0.5`, `20`), and rotated orientations; verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsSurfacePreparing.ts#AutoMovieKinematicsSurfacePreparing.ISurfaces.gaps

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the solids that the sites of one rig name. A scan of the identifiers in the call path for action, body-part and object words found none beyond mechanism and geometry terms.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: the solids that sites name are selected and each is prepared by the public geometry gap preparer, whose methods are cited there (`surface-touch/listGaps.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

`AutoMovieKinematicsRigAdmission.admit` (`packages/kinematics/src/internal/staging-reading/checkMesh.ts` and `checkRigLinks.ts`) validates every solid with `prepareSurfaceGap` and removes defective solids with findings before any admitted rig reaches `listGaps`. Verified by `packages/kinematics/src/services/AutoMovieKinematicsSurfacePreparing.test.ts` (4 cases).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`packages/kinematics/src/services/AutoMovieKinematicsSurfacePreparing.test.ts` (3 cases) verifies cached `ISurfaces.lines` and `ISurfaces.gaps` parity across unrelated shapes (cylinder, sphere, box, capsule), scales (`0.05`, `0.5`, `20`), and rotated orientations; verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

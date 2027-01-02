# src/services/AutoMovieKinematicsRigAdmission.ts#AutoMovieKinematicsRigAdmission.admit

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`admit` delegates to `admitRig` (`src/internal/staging-reading/admitRig.ts`), which validates and mends geometric rig declarations (links, joints, channels, couplings, shares, sites, ends, carriers, symmetries, materials, relations, landmarks, and sounds) across arbitrary rigs and actions using Geometry and Interface only. Excluded physical mass, volume, and inertia checks and totals have been removed: `checkRigLinks` (`src/internal/staging-reading/checkRigLinks.ts`) and `checkRigContents` (`src/internal/staging-reading/checkRigContents.ts`) omit `checkRigMass`/`AutoMoviePhysicsLinkInertia`, `checkRigLoose` (`src/internal/staging-reading/checkRigLoose.ts`) omits `measureLoose` and returns `0`, and `readRig` sets `mass: null` on `IAutoMovieResolvedRig`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Validation walks links, joints, sites, couplings, and structural loose declarations once per mend round and performs zero mass, volume, inertia, gravity, or equilibrium work.
- Direct calculation: Names, ranges, directions, outlines, couplings, and shares are validated and mended directly by `readRigLaws` and the structural checkers.
- Solving: No coordinate or target is solved, with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Checks are split per rig part in deterministic `PARTS` order, mend rounds repeat only on structural faults, and resolved links, coordinates, and sites are indexed once.
- Bounds: Invalid numbers are mended to declared bounds or omitted with findings carrying original values; no tolerance is relaxed.
- Simplification: `reindexShortRig` avoids re-validating when follower links are removed, and `digestRig` computes a stable content digest for reuse.
- Approximation: Structural mending follows exact deterministic rules with no numeric approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`admit` is completely stateless per call, builds a fresh pure-kinematic `IAutoMovieResolvedRig` with `mass: null`, and retains no module-level or hidden cache.

- satisfied: true

# src/services/AutoMovieKinematicsRigAdmission.ts#AutoMovieKinematicsRigAdmission.named

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`named` returns `namedParts(staging)` (`src/internal/staging-reading/namedParts.ts`), which scans staging text once and returns the rig links and joints named anywhere by id. It is a generic name-filtering helper independent of actions and rigs and performs no mass, gravity, equilibrium, or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Staging texts are collected once; for a queried rig only its links and joints are checked against a Set, with no excluded work.
- Direct calculation: Names are compared directly by exact text membership and sorted by code units.
- Solving: No solve or simulation.
- Decomposition: The staging walk is shared for all queried rigs; each rig query is independent.
- Bounds: Only exact id matches are returned; no tolerance.
- Simplification: `textsOf` builds one Set reused across rig queries and Set lookup avoids tree scans.
- Approximation: Exact name comparison.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`named` prepares `texts` once for all rig queries of the same staging and returns a closure; it stores no global state and is invalidated by calling `named` again for an edited staging.

- satisfied: true

# src/services/AutoMovieKinematicsRigAdmission.ts#AutoMovieKinematicsRigAdmission.project

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`project` calls `admitRig(admitted.rig, keep, admitted)` (`src/internal/staging-reading/admitRig.ts`), using the already admitted rig as prepared input and removing pure-follower links via `leaveFollowers`/`reindexShortRig`. It performs only structural filtering and reindexing, copies `mass` (`null`) unchanged, and computes no mass, gravity, equilibrium, or simulation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: It reuses the supplied admitted rig with no re-reading of raw rigs; only retained links and their coordinates and couplings are reindexed.
- Direct calculation: Kept links, coordinates, and couplings are mapped directly from old to new indices; `reindexShortRig` remaps arrays and symmetry maps.
- Solving: No coordinate or target solve.
- Decomposition: Removed pure followers and retained links are separated; each coupling member is remapped or triggers fallback re-read if it points to a removed member.
- Bounds: If reindexing cannot retain a reference, it falls back to re-reading the shorter rig; no tolerance is involved.
- Simplification: `reindexShortRig` avoids a second full `readRig` validation and digest when possible.
- Approximation: Exact structural reindexing; no numeric approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`project` is stateless per call and explicitly reuses the caller's admitted rig rather than re-preparing raw declarations; it returns a new filtered rig while preserving the original whole-rig mapping with no hidden cache.

- satisfied: true

# src/services/AutoMovieKinematicsWorkSharing.ts#AutoMovieKinematicsWorkSharing.carry

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`carry` delegates to `carrySolution` (`src/internal/least-work/carrySolution.ts`), which maps a solved span's corrections onto a matched copy span by time affine transform, symmetry/reflection, and root frame change. It is a generic curve and transform mapping using Geometry quaternions and vectors and Interface pieces, and performs no mass, gravity, equilibrium, or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only corrections of mapped bodies and coordinates listed in `copy` are processed; unmapped bodies are refused, and no excluded physics work runs.
- Direct calculation: Curves are scaled and retimed directly in `later()` by pace powers; root transforms are mapped directly by `mapRootCurve`/`carryingFrame`.
- Solving: No coordinate or target solve; copying is direct affine and symmetry mapping.
- Decomposition: The copy description lists body images, coordinate maps, holder frame, and symmetry; each correction body is transformed independently.
- Bounds: `secondOf`/`scale` verify reversible affine and numeric transformations with `Object.is`; non-exact pace or holder change triggers a refusal (`refuse`/`uncalculated`) rather than lossy copy.
- Simplification: Reuses exact span endpoints and time mapping shortcuts; factor scales are computed once per pace (`paceScales`).
- Approximation: No approximation is accepted: inexact arithmetic, time mapping, or holder change is refused, and copied curves are exact algebra where accepted.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`carry` is stateless per call and explicitly consumes the `copy` produced by `share` plus the source `corrections`; it retains no global cache and refuses mismatched images rather than silently reusing.

- satisfied: true

# src/services/AutoMovieKinematicsWorkSharing.ts#AutoMovieKinematicsWorkSharing.share

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`share` delegates to `shareSpans` (`src/internal/least-work/shareSpans.ts`), which writes normalized geometric span problems (`findSpanProblem`) and matches equal partners under time shift, rigid motion, and rig symmetries across arbitrary rigs and actions. Excluded gravity, mass, and support classification has been removed from `findSpanProblem` (`src/internal/least-work/findSpanProblem.ts`): `BEYOND` contains only `"clearance"`, `weighs()` and `staging.staging.gravity` reads are removed, and `upright` is always `false`, performing zero gravity, mass, or equilibrium work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Spans with no partner or matching form are skipped, and zero gravity, mass, or support-equilibrium classification work executes.
- Direct calculation: Normalized problem descriptions are built directly from statement and frame structure through `prepareProblemContent`/`write`, and matching uses exact text equality (`known` map).
- Solving: No coordinate is solved; copy eligibility checks affine and symmetry equality directly (`matches`, reversible pace) with zero dynamics starts and zero weighing.
- Decomposition: Spans and rig symmetries are indexed independently; paired spans compare only the geometric statements and bodies they read.
- Bounds: Copy eligibility requires exact reversible affine and clock matching (`Object.is`); non-reversible changes remain `own` without relaxing tolerances.
- Simplification: `prepareSpanIndex`, `forms`, and `known` deduplicate identical span descriptions so only the first span solves and rig symmetries pre-register partner images.
- Approximation: Sharing requires exact structural equivalence or exact reversible transform; no approximate matching.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`share` builds all indexes and result maps locally per call with zero global cache, returning explicit `own`/`copy` plans consumed by `carry` and agreeing identically across repeated calls.

- satisfied: true

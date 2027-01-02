# src/services/AutoMovieKinematicsClipFitting.ts#AutoMovieKinematicsClipFitting.fit

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`fit` delegates to `fitClip` (`src/internal/clip-fitting/fitClip.ts`), which fits recorded poses to a rig without solving a pose at each recording second, writing ordinary base, goal and relation statements through `writeClipStatements`. It is generic over rig topology and motions, uses only Geometry and Interface roots, and computes no gravity, mass, volume, inertia, equilibrium or simulation; the `gravity` report field is only `scale / (pace * pace)`, a kinematic scale term.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: `fitClip` prepares sampled frames, links and touch plans only for recorded seconds carrying news and records omitted entries in findings; it does not run excluded physics work.
- Direct calculation: Rig dimensions, joint values and sliding coordinates are resolved directly by `solveJointAngles`, `solveAxisAngles`, `solveSlides` and `reduceClipKeys` without a general pose search.
- Solving: Free coordinates are reduced to keyed scalar/axis fits and contact-relative holds; no dynamics simulation or physics fallback runs.
- Decomposition: Links and contacts are grouped by carrier (`listClipChain`, `groupClipSpans`, `prepareClipLinks`) and fitted independently per link and contact span.
- Bounds: Key counts shrink until the cubic error stays within half the tolerance while the rest is reserved for key removal; `warnClipFit` reports undecided intervals and exhausted refinements without widening tolerance.
- Simplification: Equal passes and neighbouring equal cubics collapse via `reduceClipKeys` and `foldClipTransfers`, sharing keyed tracks across links.
- Approximation: Cubic Hermite pieces bound between-sample error by the fourth-derivative bound in `boundClipTurns`/`prepareClipProof`; open bounds remain reported as `undecided` with both keys retained.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`fit` prepares its frames, links, touch triggers and proofs once per call and returns plain statements; it keeps no module-level or input-attached cache across requests. All scratch maps (`transfer`, `spans`, `holds`, `touches`) live in `fitClip` and are released with the answer, so an unchanged recording produces the same statements as a fresh compilation.

- satisfied: true

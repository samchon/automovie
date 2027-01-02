# src/services/AutoMovieKinematicsSurfaceRolling.ts#AutoMovieKinematicsSurfaceRolling.place

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`place` delegates to `placeRolling` (`src/internal/surface-rolling/placeRolling.ts`), which composes the round side frame from its supporting surface and rig using `seePair`/`placeRound` and `AutoMovieGeometry`. It is a generic kinematic rolling-contact placement, uses only Geometry/Interface, and performs no mass, gravity, equilibrium or dynamics simulation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only the requested statement/second/side is placed; non-rolling or missing sides return null, and no excluded physics work runs.
- Direct calculation: The pair is resolved directly by `seePair` and the round frame by `placeRound`; no iterative solve here.
- Solving: No coordinate/target solve; surface contact placement is direct geometry.
- Decomposition: `seePair` identifies the rolling pair once; `placeRolling` composes the support/round frames for the single relation.
- Bounds: Only distinct trial solutions are accepted; ambiguous/missing contact returns null, with no tolerance relaxation.
- Simplification: `placeRolling.prepare` caches `seePair` per statement for repeat knot visits (when used internally).
- Approximation: Uses exact surface geometry touches from Geometry; no curve fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The public `place` calls `placeRolling` without a prepared map, so it is stateless and retains no cache; no preparation is duplicated across calls.

- satisfied: true

# src/services/AutoMovieKinematicsSurfaceRolling.ts#AutoMovieKinematicsSurfaceRolling.prepareTouch

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareTouch` returns `prepareTouching` (`src/internal/surface-rolling/prepareTouching.ts`), which prepares surface pairs and reads contact hold/roll/slide state from a supplied staged sample. It is a generic kinematic contact reading over Geometry surface/shape queries with no mass, gravity, equilibrium or simulation calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Surfaces/anchors are prepared once; each sample call reads only the touched pair relevant to that sample, and no excluded work runs.
- Direct calculation: Contact state/slip/speeds are computed directly from the sample's link/loose frames and the prepared surfaces.
- Solving: No coordinate/target solve; contact migration/slip is read geometrically.
- Decomposition: The two sides are pinned into rigid/loose frames independently and combined in `overLinks`/`overLoose`.
- Bounds: Slip and `along` speeds are bounded; `still` threshold classifies slide, and undecidable curvature/bound cases return `undecided` without changing tolerance.
- Simplification: Pair orientation/anchors are prepared outside the sample loop; loose-nearest-point scans reuse the sampled arrays.
- Approximation: Contact speeds use direct frame derivatives where available; slip/along bounds may be conservative and the finding reports `undecided` when no single speed/error bound applies.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepareTouch` prepares pair geometry once and returns a pure closure over the supplied sample; it keeps no per-sample state or global cache and can be reused across samples of the same motion.

- satisfied: true

# src/services/AutoMovieKinematicsSurfaceRolling.ts#AutoMovieKinematicsSurfaceRolling.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`read` delegates to `readRolling` (`src/internal/surface-rolling/readRolling.ts`), which inspects the rig and relation frames to list coordinates that may roll/steer/head/tumble. It is a generic kinematic capability query using rig topology/Geometry, with no mass, gravity, equilibrium or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only the requested statement and rig are inspected; flat/flat or open-plane relations return null, and no excluded work occurs.
- Direct calculation: Rolling coordinates come directly from `readRoller`/`openCoordinates` and stated-coordinate exclusion.
- Solving: No coordinate/target solve.
- Decomposition: Round/flat sides, spin/steer/trail/head/tumble roles and free coordinates are identified independently.
- Bounds: Only coordinates permitted by couplings/ranges and `stated` exclusions are returned; tolerance compares trail to distance tolerance.
- Simplification: Reuses `readRoller` geometry and appends free coordinates once.
- Approximation: Exact capability/flag determination from the rig; no numeric fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`read` is stateless and computes only from the supplied rig/relation/stated inputs.

- satisfied: true

# src/services/AutoMovieKinematicsSurfaceRolling.ts#AutoMovieKinematicsSurfaceRolling.roll

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`roll` delegates to `rollBody` (`src/internal/surface-rolling/rollBody.ts`), which derives rolling corrections from contact geometry, radius, steering/trailing laws and movement pieces through `walkRolling`, `rollAxle`, `placeFixed`, `writeRolled` and `boundSlip`. It is generic across round/flat bodies and rigs, uses Geometry/Interface only, and performs no mass, gravity, equilibrium or dynamics simulation; slip is kinematic contact geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: A body with no leads returns immediately; only its rolling sections/touches are walked, and no excluded physics work runs.
- Direct calculation: Coaxial wheel on a fixed tangent reads signed travel directly from the cubic path (`rollAxle`); other contacts follow radius/trailer/caster steering laws directly.
- Solving: No iterative pose or dynamics solve; `walkRolling` integrates rolling steps and refines step size when `boundSlip` exceeds tolerance, without a physics fallback.
- Decomposition: Relations are split into leading sections/touches per body (`listRollSections`, `prepareRollSection`); each round/flat contact is handled separately.
- Bounds: `boundSlip` bounds slip over each interval against distance tolerance; finer walks halve ratio until a bound is met or no improvement, and unresolved contacts report `undecided`.
- Simplification: Direct signed-travel shortcut for fixed-tangent wheels; previous correction retained if a finer walk loses a bound; literal full turns handled by `listFullTurns`.
- Approximation: Rolling walked at adaptive steps is checked after folding by `boundSlip`; slips without a conservative bound are reported `undecided` with the best correction, never hidden.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`roll` builds its correction once per call from the supplied pieces/leads and keeps only local maps; it retains no global cache and returns the corrections plus findings for the caller to fold.

- satisfied: true

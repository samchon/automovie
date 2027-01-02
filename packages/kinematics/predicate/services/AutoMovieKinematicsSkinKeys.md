# src/services/AutoMovieKinematicsSkinKeys.ts#AutoMovieKinematicsSkinKeys.choose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`choose` delegates to `chooseSkinKeys` (`src/internal/skin-keys/chooseSkinKeys.ts`), solving skin contact/corrective/strain keys over an interval via Geometry skin operations, `prepareDrawnRig`, `cutSkinMotion`, `holdsBetween` and `limitSkinMiss`. It is generic over models/bodies/actions, uses only public Geometry/Interface roots, and computes no mass, gravity, equilibrium or dynamics simulation (loose or placement data only gates eligibility).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only requested/exposed pictures and body life spans are solved; skins with no moving inputs/static values reuse holds, and no excluded physics runs.
- Direct calculation: Poses are read directly from the motion curve once per picture; `chooseSkinKeys` solves each skin through Geometry `AutoMovieGeometrySkinKeys`/`prepareMiss`/`measureSkinReaches` rather than a general trajectory solve.
- Solving: Selected skin pictures are solved by the Geometry skin solver when needed; `listUnprovenPictures` counts unresolved selections and unproven spans are reported as warnings rather than solved by dynamics.
- Decomposition: Each skin (and split parts) is solved independently; moving inputs are reduced to `leading`/`following` coordinate sets (`turning`, `listSkinFolds`), and pictures cut at `FRAME_STEP`/requested times.
- Bounds: Surface error is limited by `limitSkinMiss` (3 rows at pictures, lever/50 for folds) and checked across holds; failed lines keep solved points, and `undecided` names pictures needing the original solver.
- Simplification: Static skins with all inputs unchanged reuse holds; `cutSkinMotion` strips unrelated bodies; `previousPart` candidate caching reuses repeated pose solves only after checking declared inputs.
- Approximation: Linear skin blend between keys is bounded by Geometry measures at solved pictures; where no input proof exists for the span, `undecided` is reported and the original solver is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`choose` calls `cutSkinMotion` unless the motion is already cut/requested pictures are used, reuses the caller's prepared Geometry model (`props.prepared ?? prepareModel`) for repeated intervals, and reuses poses across identical inputs inside the call. It keeps no state between calls, and caller-supplied `prepared` must match the same model.

- satisfied: true

# src/services/AutoMovieKinematicsSkinKeys.ts#AutoMovieKinematicsSkinKeys.cut

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`cut` delegates to `cutSkinMotion` (`src/internal/skin-keys/cutSkinMotion.ts`), extracting one body's existence, coordinate curves and constant root holds over an interval. It is a generic motion slicing utility with no mass, gravity, equilibrium or simulation calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only the requested body and interval are processed; curves are cut once and shared coordinate curve indices are deduplicated via `indices`, with no excluded work.
- Direct calculation: Existing coordinate curves are cut directly by `cutCoordinate`/`cutCurve`; root place/attitude are constant `holdValue` curves.
- Solving: No coordinate or target solve.
- Decomposition: The body is isolated as body 0 with only its own curves and existence spans clipped to the interval.
- Bounds: Interval endpoints are exact; curve jump terminals are preserved when the curve has an end discontinuity.
- Simplification: Shared curve indices map to one cut curve; unrelated bodies/relations/events are omitted.
- Approximation: Exact curve slicing with no interpolation (preserves inactive piece origin for rounding).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`cut` is stateless and reuses `cutCurve`/`holdValue`; equal inputs produce equal trimmed motions, letting downstream callers detect whether a skin needs re-solving.

- satisfied: true

# src/services/AutoMovieKinematicsSkinKeys.ts#AutoMovieKinematicsSkinKeys.follow

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`follow` delegates to `prepareDrawnRig` (`src/internal/skin-keys/prepareDrawnRig.ts`), building a poser that maps staged rig values to a model skin rig and reports moved skin coordinates. It is generic over staged/skin rigs, uses Geometry rig-pose operations and `sweepTree` velocities without mass, and performs no mass, gravity, equilibrium or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only rig links/coordinates are mapped; static rest poses are laid once, and `movers` computes the following-demand set only when requested (lazy `demand`).
- Direct calculation: Rest placement and pose forward kinematics are computed directly by `prepareRigPoser`/`prepareWholeRig`/`sweepTree`.
- Solving: No inverse solve; forward kinematics only, no dynamics simulation or fallback.
- Decomposition: Staged and skin rig coordinates are matched by `(of, axis)`; carriers map model links to staged links, and `whole` leaders cover removed followers.
- Bounds: Missing model links fall back to staged link numbers or origin; no numeric tolerance is changed.
- Simplification: `prepareRigFollowing` gives one follow function for rest/pose, and `demand` is created lazily only for `movers`.
- Approximation: Rigid transform/forward kinematics are exact; rest values for unmatched coordinates fall back to declared rest.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`follow` prepares the poser/rest/follow functions once and returns reusable callbacks (`pose`, `movers`, `follow`) scoped to the caller's `IDrawnRig`; it keeps no global cache and invalidates by calling `follow` again for a new rig.

- satisfied: true

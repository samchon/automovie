# src/services/AutoMovieKinematicsSkinKeys.ts#AutoMovieKinematicsSkinKeys.choose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`choose` prepares a skin track for a staged body and a drawn model over a requested interval. `packages/compiler/src/internal/staging-skins/recordSkins.ts` supplies those inputs. `src/internal/skin-keys/chooseSkinKeys.ts` owns timing, tolerances and warnings. Geometry supplies the surfaces and signals through `AutoMovieGeometrySkinKeys` and the sampling law through `AutoMovieGeometryMotionKeys.select`. The same path serves the folding tube and the hinged beam.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Reviewed and applied. An absent rig, absent skin or interval outside the body's life needs no pose solve. The motion on each side of a fold and the target drivers guide the first solves. A signal can require a solve even when those guides are constant. `chooseSkinKeys.ts` skips signals on a single step.
- Direct calculation: Reviewed and applied. A request for a pose reads the compiled cubics. A signal reads the posed links. Neither requires the deformed surface. A request for the deformed vertices can still require Geometry to evaluate a fold, strain or contact at that pose. Sharing an endpoint solve cannot establish a hold.
- Solving: Reviewed and applied. Contacts, folds, strain and fitted layers need a surface at each pose requested by Geometry.
- Decomposition: Reviewed and applied. `cutSkinSteps.ts` cuts the interval where a value or a rate jumps, and each part is chosen by itself. A key at an end is solved from that second alone, so two intervals agree where they meet.
- Bounds: Reviewed and applied. `limitSkinMiss.ts` uses the smaller of 1/350 of the greatest side and 1/50 of the applicable lever. Geometry splits when the bound fits a gap on its own but the larger endpoint miss exhausts the tolerance on the longer line. `listUnprovenPictures.ts` retains oversized finite bounds alongside infinite ones. The sixteenth-step limit gives no proof by itself.
- Simplification: Reviewed and applied. Curves that move nothing are left out once, and a motion that is cut already is not cut again.
- Approximation: Reviewed and applied for the requested pictures. `holdsBetween.ts` checks the coefficients throughout each interval. `prepareRigFollowingDemand` traces the links and values in `ISkin.depends` through couplings, twists and floors. `prepareDrawnRig.ts` includes leaders of missing followers. When none of these inputs moves, `boundMissRounding.ts` bounds the remaining error of blending the same surface. `chooseSkinKeys.ts` passes Infinity for other gaps, including unknown dependencies. `listUnprovenPictures.ts` collects pending pictures on unproved lines. The solver evaluates them before the result leaves preparation. A single `undecided` warning identifies the remaining uncertainty between moving pictures. `recordSkins.ts` forwards it. An outgoing terminal value can end a hold even when all cubic coefficients describe a constant pose. [cutSkinSteps](../../src/internal/skin-keys/cutSkinSteps.ts) cuts there, and the constant-pose check includes the terminal. At a smooth stop [the selector](../../src/internal/skin-keys/chooseSkinKeys.ts) checks every relevant polynomial over the candidate hold and keeps both ends even if the surrounding motion needs no split for its size. Only the two boundary poses enter the selection for that hold. A point request solves the original law for that instant. [The Geometry reader](../../../geometry/src/motion/AutoMovieGeometryMotionKeys.ts) can evaluate an unproved interval when supplied with the original solver. The compiled pictures alone contain neither that solver nor a bound on a moving contact. [Explicit exposure times](../../src/services/AutoMovieKinematicsSkinKeys.ts) use the original pose and skin solver during preparation. Times outside the requested interval or body lifetime are skipped. A successful exact exposure supplies the result of the original solver at that second and side. For consecutive exposures in one life, the selector checks constant input polynomials before marking a hold. A change inside the interval or a break in the body's life prevents a hold despite identical endpoint poses. The default moving preview is checked at every requested picture. A moving interval remains open between pictures. The local surface map contains at most one entry for each requested pose index. An open line compares the solved pictures against the actual chosen endpoints in the normalized vertex norm. A miss above one unit keeps all its measured poses, including the fractional ones. This preserves every earlier comparison when the inserted key replaces a line. No lookup on a player invokes the solver.

Explicit pictures read the supplied motion directly. [chooseSkinKeys](../../src/internal/skin-keys/chooseSkinKeys.ts) skips the interval cut and the mesh scan for interpolation limits. The interval preview retains the incoming side. Kinematics cannot recover an outgoing pose that was already discarded before the call. Compiler and Render must prepare unheld exposure times from a matching live source. A continuous guarantee on other moving intervals still needs a bound from the Geometry skin solver.

[cutSkinMotion](../../src/internal/skin-keys/cutSkinMotion.ts) now preserves the outgoing value of a coordinate as its terminal value when a cut ends on a jump. The cubic still ends on the incoming side. The preview still ends at the incoming pose.

`sharesSurface.ts` compares every declared frame and value bit for bit against the last solve and the previous part's end. A prepared solver with no dependency list may reuse the identical pose object only. Agreement at two instants cannot prove a hold between them.

For garments, `packages/geometry/src/internal/skin-keys/prepareGarmentWearer.ts` includes the wearer, obstacle joints and their ancestors. `dressModelSkins.ts` adds the joints of the cloth and attached solids. These also place the initial buffers that a failed fit can leave partly untouched. `packages/interface/src/garment/IAutoMovieGarmentStretchFit.ts#update` requires identical written positions and report at identical inputs, independent of call order. `split` carries the proved hold to each part.

[Render body preparation](../../../render/src/internal/skeletal-pose/prepareSkinSamples.ts) can receive the live staging reader, drawn model, prior tracks and the actual exposure or seek seconds. For each requested side it checks every track by [the same lookup as drawing](../../../render/src/internal/skeletal-pose/locateSkinKey.ts). A key carries [heldUntil](../../../interface/src/model/IAutoMovieSkinTrack.ts) only within one continuous part and only for an eligible solver. A small measured miss, matching ends and a silent warning list give no certificate. A held key supplies one surface at full weight. A moving gap shorter than a picture still needs the original law.

One uncovered part triggers one body point request through [Compiler](../../../compiler/src/internal/staging-skins/recordSkins.ts). Point identity distinguishes the incoming side at a jump. All point reads precede reporting, so a reporter that edits or closes the session cannot change the next answer. Reports retain demand order and each answer retains finding order. [Playback](../../../render/src/internal/skeletal-pose/bindStagedBody.ts) keeps both limits independently and never inserts them into the surrounding blend. The terminal read takes the incoming limit. A refusal keeps the error and uses a preview from the same side, or rest until a replacement arrives. [Instance binding](../../../render/src/internal/scene-assembly/prepareSceneModel.ts) records the shape before reporting, so a shape edit there invalidates the prepared points. An unsuccessful solve gives no accuracy guarantee.

The bound stays infinite when a dependency moves, even if the surface could stay still. A whole coupling or the chain of a floor can include coordinates that do not affect a given pose. Motion of a common ancestor changes the solver's frame arithmetic, and a zero overlap signal includes touching boxes.

A skin whose own links bend can keep one surface too. Without a strain, a solve adds nothing while every fold stays below its onset and the boxes of every contact pair lie apart. No bound states that here, because it would hold for almost no gap. A field reaches beyond the end of its segment by the greatest distance of its surface from the bone, so the boxes of two neighbours overlap at rest already unless a segment is very slender, and the one skin of a figure carries the folds of all its joints. Beyond an onset or in a contact no source gives a bound at all.

The exact path covers only the supplied seconds and sides with usable answers. Film placement can receive a player after the session closes. It has no general source of the matching live staging and model or advance list of arbitrary seeks. [chooseSkinKeys](../../src/internal/skin-keys/chooseSkinKeys.ts) therefore cannot certify an arbitrary seek inside a moving preview interval. A solved exposure has zero interpolation error at its own instant. That says nothing about the solver's own residual or an unsolved picture. [holdsBetween](../../src/internal/skin-keys/holdsBetween.ts) handles a constant interval separately and rejects a moving input even when the surfaces at its ends agree.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`recordSkins.ts` passes the prepared model and retains the tracks by motion, model, interval and point side. The rig is joined once per call. All skins share posed pictures, with no global store. A prepared player reads its retained points or tracks without solving.

- satisfied: true

# src/services/AutoMovieKinematicsSkinKeys.ts#AutoMovieKinematicsSkinKeys.cut

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[cutSkinMotion](../../src/internal/skin-keys/cutSkinMotion.ts) selects one body's coordinate curves and existence spans over the requested interval. The root stands at the origin. The [Compiler](../../../compiler/src/internal/staging-skins/recordSkins.ts) uses these inputs to identify the skin tracks across edits. The same rule applies to every rig.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Drops all unrelated bodies, relations, events, instants, loose parts, and root motion (since rigid root translation/rotation does not deform skins), slicing only active coordinate curves of `body`.
- Direct calculation: reviewed and applied. Slices curves algebraically via `cutCurve` and clips `exists` spans directly with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `cut`.
- Decomposition: reviewed and applied. Isolates skin-driving coordinate trajectories from world placement and other bodies so edits elsewhere leave the cut motion identical.
- Bounds: reviewed and not applicable. Exact curve and interval slicing.
- Simplification: reviewed and applied. `src/internal/skin-keys/cutSkinMotion.ts` deduplicates shared curve indices via a call-local `indices` `Map` so two coordinates sharing a curve index cut it once.
- Approximation: reviewed and not applicable. The polynomial describes the incoming side. At an end knot [cutCoordinate](../../src/internal/skin-keys/cutSkinMotion.ts) compares both sides of the original coordinate and preserves a different outgoing value as the terminal sample.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `cutCurve` and `holdValue` with per-call curve-index deduplication (`indices` `Map`) and no global caches or `WeakMap`, specifically enabling callers to detect edit-invariance for skin tracks with zero playback solves.

- satisfied: true

# src/services/AutoMovieKinematicsSkinKeys.ts#AutoMovieKinematicsSkinKeys.follow

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Builds an `IDrawnRig` adapter mapping a staged body's `IAutoMovieResolvedRig` coordinates and poses onto a model's `IAutoMovieSkinRig` via `src/internal/skin-keys/prepareDrawnRig.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates rig posing, whole-rig expansion, and follower binding to `@automovie/geometry` (`AutoMovieGeometryRigPoseOperations.{prepareRigPoser,prepareWholeRig,prepareRigFollowing}`) and forward kinematics to `sweepTree`. [Render](../../../render/src/internal/skeletal-pose/bindStagedBody.ts) calls it for each drawn body.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Prepares `poser`, `whole`, `rest`, `lead`, and `carriers` once so every subsequent `pose(values)` or `follow(posed)` call runs only forward mapping without re-resolving link or coordinate names. What `movers` needs is prepared at its first call, which only `choose` makes for a skin that asks for a bound, so drawing a body never prepares it.
- Direct calculation: reviewed and applied. Maps matching link/coordinate names once and evaluates rest frames via a single `sweepTree` call with zero optimization or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `follow`.
- Decomposition: reviewed and applied. Separates one-time rig alignment (`prepareDrawnRig`) from per-sample posing (`pose`, `follow`).
- Bounds: reviewed and not applicable. Exact forward-kinematic alignment.
- Simplification: reviewed and applied. `src/internal/skin-keys/prepareDrawnRig.ts` indexes skin `coordinates` once by `(of, axis)` in a nested `Map` instead of `O(stagedCoords * skinCoords)` `coordinates.findIndex`.
- Approximation: reviewed and not applicable. Exact forward-kinematic transfer.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepares `poser`, `whole`, `rest`, `lead`, and `carriers` once with indexed coordinate lookup for repeated `pose`/`follow` evaluations with zero playback solves and no global caches or `WeakMap`. The adapter depends on both rigs alone, so an edited and a restored rig give what a fresh one gives.

- satisfied: true

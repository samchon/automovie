# src/services/AutoMovieKinematicsSkinKeys.ts#AutoMovieKinematicsSkinKeys.choose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`choose` prepares a skin track for a staged body and a drawn model over a requested interval. `packages/compiler/src/internal/staging-skins/recordSkins.ts` supplies those inputs. `src/internal/skin-keys/chooseSkinKeys.ts` owns timing, tolerances and warnings. Geometry supplies the surfaces and signals through `AutoMovieGeometrySkinKeys` and the sampling law through `AutoMovieGeometryMotionKeys.select`. The same path serves the folding tube and the hinged beam in `src/services/AutoMovieKinematicsSkinKeys.test.ts`, with different link names, axes and proportions.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Reviewed and applied. An absent rig, absent skin or interval outside the body's life needs no pose solve. The motion on each side of a fold and the target drivers guide the first solves. A signal can require a solve even when those guides are constant. `chooseSkinKeys.ts` skips signals on a single step.
- Direct calculation: Reviewed and applied. Poses are read from the compiled cubics and signals from the posed links, so neither needs a surface.
- Solving: Reviewed and applied. Contacts, folds, strain and fitted layers need a surface at each pose requested by Geometry. `src/internal/skin-keys/chooseSkinKeys.test.ts` compares the stored surfaces with 61 direct picture solves and 60 additional midpoint solves. The driven tube used 44 solves on the path with a corner and 51 on the smooth path. The quick contact required 145, including fractional poses. Its control using only 61 picture solves missed the midpoint at 107/60 s by 1.125 times the limit.
- Decomposition: Reviewed and applied. `cutSkinSteps.ts` cuts the interval where a value or a rate jumps, and each part is chosen by itself. A key at an end is solved from that second alone, so two intervals agree where they meet.
- Bounds: Reviewed and applied. `limitSkinMiss.ts` uses the smaller of 1/350 of the greatest side and 1/50 of the applicable lever. Geometry splits when the bound fits a gap on its own but the larger endpoint miss exhausts the tolerance on the longer line. `listUnprovenPictures.ts` retains oversized finite bounds alongside infinite ones. `src/internal/skin-keys/listUnprovenPictures.test.ts#keeps a finite gap over the limit beside a gap without a bound` checks both and skips an intervening certified line. The sixteenth-step limit gives no proof by itself.
- Simplification: Reviewed and applied. Curves that move nothing are left out once, and a motion that is cut already is not cut again.
- Approximation: Reviewed, with an open bound. `holdsBetween.ts` checks the coefficients throughout each interval. `prepareRigFollowingDemand` traces the links and values in `ISkin.depends` through couplings, twists and floors. `prepareDrawnRig.ts` includes leaders of missing followers. When none of these inputs moves, `boundMissRounding.ts` bounds the remaining error of blending the same surface. `chooseSkinKeys.ts` passes Infinity for other gaps, including unknown dependencies. `listUnprovenPictures.ts` collects unsolved pictures on unproved lines for one `undecided` warning per skin. `recordSkins.ts` forwards it. An outgoing terminal value can end a hold even when all cubic coefficients describe a constant pose. [cutSkinSteps](../../src/internal/skin-keys/cutSkinSteps.ts) cuts there, and the constant-pose check includes the terminal. [The terminal control](../../src/internal/skin-keys/chooseSkinKeys.test.ts) checks both surfaces at 0.5 s against separate solves at 0 and 140 degrees. At a smooth stop [the selector](../../src/internal/skin-keys/chooseSkinKeys.ts) checks every relevant polynomial over the candidate hold and keeps both ends even if the surrounding motion needs no split for its size. Only the two boundary poses enter the selection for that hold. The smooth stop control checks a single solved surface from 1 to 2 s between two moving cubics, distinct ordered keys and both outer endpoints. A hidden excursion between pictures still fails the coefficient test. A point request solves the original law for that instant. [The Geometry reader](../../../geometry/src/motion/AutoMovieGeometryMotionKeys.ts) can evaluate an unproved interval when supplied with the original solver. The compiled pictures alone contain neither that solver nor a bound on a moving contact. [Explicit exposure times](../../src/services/AutoMovieKinematicsSkinKeys.ts) use the original pose and skin solver during preparation. Times outside the requested interval or body lifetime are skipped. The contact control requests two distinct valid instants, including a repeated midpoint, and two outside. It gets two solves and two shaded keys, including the 140 degree pose invisible at both ends. These keys answer the requested pictures exactly. For consecutive exposures in one life, the selector checks constant input polynomials before marking a hold. In the exposure control the four valid pictures share one solve. Only the first gap is certified. A 140 degree excursion inside the second and a break in the body's life inside the third prevent a hold despite identical endpoint poses. The default moving preview still has no general error bound between them.

Explicit pictures read the supplied motion directly. [chooseSkinKeys](../../src/internal/skin-keys/chooseSkinKeys.ts) skips the interval cut and the mesh scan for interpolation limits. `src/internal/skin-keys/chooseSkinKeys.test.ts#exact exposures keep the outgoing pose at a window end on a jump` passed. The earlier cut incorrectly held the first surface through the outgoing picture. The two requested times now require two solves and zero mesh reads for limits. Their surfaces match direct solves at 0 and 140 degrees. The interval preview retains the incoming side. Kinematics cannot recover an outgoing pose that was already discarded before the call. Compiler and Render must prepare unheld exposure times from a matching live source. A continuous guarantee on other moving intervals still needs a bound from the Geometry skin solver.

The focused Kinematics selection passed 119 cases in 11 files. Independent review and full same-revision CI for the operation and its consumers remain outstanding.

`sharesSurface.ts` compares every declared frame and value bit for bit against the last solve and the previous part's end. A prepared solver with no dependency list may reuse the identical pose object only. Agreement at two instants cannot prove a hold between them.

For garments, `packages/geometry/src/internal/skin-keys/prepareGarmentWearer.ts` includes the wearer, obstacle joints and their ancestors. `dressModelSkins.ts` adds the joints of the cloth and attached solids. These also place the initial buffers that a failed fit can leave partly untouched. `packages/interface/src/garment/IAutoMovieGarmentStretchFit.ts#update` requires identical written positions and report at identical inputs, independent of call order. `split` carries the proved hold to each part.

[Render body preparation](../../../render/src/internal/skeletal-pose/prepareSkinSamples.ts) can receive the live staging reader, drawn model, prior tracks and the actual exposure or seek seconds. For each requested side it checks every track by [the same lookup as drawing](../../../render/src/internal/skeletal-pose/locateSkinKey.ts). A key carries [heldUntil](../../../interface/src/model/IAutoMovieSkinTrack.ts) only within one continuous part and only for an eligible solver. The proof is the same coefficient test as for the bound, or the absence of coordinate curves over that part. A small measured miss, matching ends and a silent warning list give no certificate. A held key supplies one surface at full weight. A moving gap shorter than a picture still needs the original law.

One uncovered part triggers one body point request through [Compiler](../../../compiler/src/internal/staging-skins/recordSkins.ts). Point identity distinguishes the incoming side at a jump. All point reads precede reporting, so a reporter that edits or closes the session cannot change the next answer. Reports retain demand order and each answer retains finding order. [Playback](../../../render/src/internal/skeletal-pose/bindStagedBody.ts) keeps both limits independently and never inserts them into the surrounding blend. The terminal read takes the incoming limit. A refusal keeps the error and uses a preview from the same side, or rest until a replacement arrives. [Instance binding](../../../render/src/internal/scene-assembly/prepareSceneModel.ts) records the shape before reporting, so a shape edit there invalidates the prepared points. An unsuccessful solve gives no accuracy guarantee.

The bound stays infinite when a dependency moves, even if the surface could stay still. A whole coupling or the chain of a floor can include coordinates that do not affect a given pose. Motion of a common ancestor changes the solver's frame arithmetic, and a zero overlap signal includes touching boxes.

A skin whose own links bend can keep one surface too. Without a strain, a solve adds nothing while every fold stays below its onset and the boxes of every contact pair lie apart. No bound states that here, because it would hold for almost no gap. A field reaches beyond the end of its segment by the greatest distance of its surface from the bone, so the boxes of two neighbours overlap at rest already unless a segment is very slender, and the one skin of a figure carries the folds of all its joints. Beyond an onset or in a contact no source gives a bound at all.

`src/internal/skin-keys/chooseSkinKeys.test.ts#a point request recovers a real contact hidden between identical pictures` demonstrates the remaining gap. A single quadratic turns the tube from zero to 140 degrees and back in 1/32 s. At 1/64 s one component of a vertex misses by more than 2/350 m. The preview has no interior picture to warn about and correctly declares no hold. A point request originally shaded the same solved surface twice. `chooseSkinKeys.ts#readPictures` now uses zero steps for a point. The local control verifies one solve, one shading pass and one key identical to the direct solve. All 32 selected Kinematics cases passed after this change, with ten outside the filter.

The exact path covers only the supplied seconds and sides with usable answers. Film placement can receive a player after the session closes. It has no general source of the matching live staging and model or advance list of arbitrary seeks. Keep this clause open for unrestricted interval interpolation. The [source map](../../../../.wiki/engine/ae30-exact-skin-samples.md) distinguishes the two demands.

[Point scheduling cases](../../../render/src/internal/skeletal-pose/prepareSkinSamples.test.ts) count requests by second and side. [Body drawing cases](../../../render/src/internal/skeletal-pose/bindStagedBodySkin.test.ts) compare an off-key exposure with an independently posed fold and preserve both limits at a join. [Compiler cases](../../../compiler/src/internal/staging-skins/recordSkins.test.ts) alternate exact sides. These consumer paths were outside this local run.

`src/services/AutoMovieKinematicsSkinKeys.test.ts#those over a held body only when the fit has unknown inputs` compares a fitted layer with and without declared dependencies. `#ends each hold at the jump and gives the outgoing key its own hold` checks both sides separately. `#solves once where its fold comes back to the same bits, and anew where it nearly does` distinguishes an exact return from a change of 2^-20 degrees. These cases passed locally, as did the checks that refuse a hold through a moving ancestor, coupling, twist or floor.

`src/internal/skin-keys/chooseSkinKeys.test.ts#a fitted sleeve returns to the same surface and findings after a different pose` uses the Physics sheet binding through Geometry, including the split track. The surfaces and findings at 90 degrees matched before and after a 15-degree bend. A two-second hold required one solve with declared dependencies. Without them the solver ran twice and supplied no `heldUntil`.

The eight completed comparisons measured the greatest vertex error at 0.7261 times the limit, at 5/3 s on the driven tube with a corner. The fitted corner and smooth paths required 124 and 111 solves. The repeated fast sleeve case reached the local time limit and remains unverified. These measurements compare the returned displacements, including any fit with findings. They do not prove a continuous bound or admission of the garment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`recordSkins.ts` passes the prepared model and retains the tracks by motion, model, interval and point side. The rig is joined once per call. All skins share posed pictures, with no global store. `src/services/AutoMovieKinematicsSkinKeys.test.ts#poses the rig once for two skins that follow it` passed locally. A prepared player reads its retained points or tracks without solving.

- satisfied: true

# src/services/AutoMovieKinematicsSkinKeys.ts#AutoMovieKinematicsSkinKeys.cut

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Slices an `IAutoMovieStagedMotion` down to the single body's coordinate curves and existence spans over `interval` (with origin root placement) so callers can hash/compare skin-relevant inputs across edits via `src/internal/skin-keys/cutSkinMotion.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates curve slicing to `cutCurve` and constant root curves to `holdValue`. The [Compiler](../../../compiler/src/internal/staging-skins/recordSkins.ts) keys the record of the skin tracks with it. The case is `cut ignores unrelated bodies and curves, deduplicates shared curve indices, and choose skips re-cutting already-cut motions` in `src/services/AutoMovieKinematicsSkinKeys.test.ts`, which has not run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Drops all unrelated bodies, relations, events, instants, loose parts, and root motion (since rigid root translation/rotation does not deform skins), slicing only active coordinate curves of `body` (`AutoMovieKinematicsSkinKeys.test.ts` 2-body Proxy demands `otherBodyReads === 0` and `unusedCurveReads === 0`).
- Direct calculation: reviewed and applied. Slices curves algebraically via `cutCurve` and clips `exists` spans directly with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `cut`.
- Decomposition: reviewed and applied. Isolates skin-driving coordinate trajectories from world placement and other bodies so edits elsewhere leave the cut motion identical.
- Bounds: reviewed and not applicable. Exact curve and interval slicing.
- Simplification: reviewed and applied. `src/internal/skin-keys/cutSkinMotion.ts` deduplicates shared curve indices via a call-local `indices` `Map` so two coordinates sharing a curve index cut it once (`AutoMovieKinematicsSkinKeys.test.ts` demands that a shared curve is cut once).
- Approximation: reviewed and not applicable. Exact polynomial slicing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `cutCurve` and `holdValue` with per-call curve-index deduplication (`indices` `Map`) and no global caches or `WeakMap`, specifically enabling callers to detect edit-invariance for skin tracks with zero playback solves. `reads of a motion only what its cut holds, and an edit behind the interval leaves that equal` in `AutoMovieKinematicsSkinKeys.test.ts` compares the cut before and after an edit and has not run on these sources.

- satisfied: true

# src/services/AutoMovieKinematicsSkinKeys.ts#AutoMovieKinematicsSkinKeys.follow

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Builds an `IDrawnRig` adapter mapping a staged body's `IAutoMovieResolvedRig` coordinates and poses onto a model's `IAutoMovieSkinRig` via `src/internal/skin-keys/prepareDrawnRig.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates rig posing, whole-rig expansion, and follower binding to `@automovie/geometry` (`AutoMovieGeometryRigPoseOperations.{prepareRigPoser,prepareWholeRig,prepareRigFollowing}`) and forward kinematics to `sweepTree`. [Render](../../../render/src/internal/skeletal-pose/bindStagedBody.ts) calls it for each drawn body. The cases are `follow aligns an unrelated multi-branch rig with mismatched model rest poses across scales and edit/restore parity` and `choose, cut, and follow work on an unrelated large-scale rectangular hinged beam bent about Z` in `src/services/AutoMovieKinematicsSkinKeys.test.ts`, which have not run on these sources.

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

Prepares `poser`, `whole`, `rest`, `lead`, and `carriers` once with indexed coordinate lookup for repeated `pose`/`follow` evaluations with zero playback solves and no global caches or `WeakMap`. The adapter depends on both rigs alone, so an edited and a restored rig give what a fresh one gives. The multi-branch case compares both and has not run on these sources.

- satisfied: true

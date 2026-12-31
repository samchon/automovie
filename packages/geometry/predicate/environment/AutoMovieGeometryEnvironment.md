# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.preparePlacementIterations

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/preparePlacementIterations.ts` maps a resolved occurrence to repeat and copy ordinals. On request it also appends the authored definition path, including a selected replacement. `src/internal/environment-runtime/readEnvironmentSpace.ts` and `src/internal/environment-runtime/environmentInput.ts` read it for active parts, openings and layout findings, and `packages/compiler/src/internal/session/part-model/compileOpeningWalls.ts` reads the same definition for walls. The reader follows names, keys and copy declarations alone and has no rule of any caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Only names, keys, replacement choices and terminal copies are read. No model, shape or mass is built, and copies of unrelated places are not indexed.
- Shape construction: Inapplicable. A path and its ordinals are data for assembly.
- Spatial queries: Inapplicable. Literal segments select a declaration. Coordinates could not tell equal names under different parents apart.
- Coupling: Applied. The selected child supplies the next scope. A keyed replacement changes the scope and the source steps, and a terminal copy adds an ordinal without a new scope.
- Numerical decisions: Applied. `src/internal/environment-runtime/prepareRepeatMember.ts` binds the count once for each generated declaration and requires the prefix, the canonical decimal and a number in range. Explicit keys use the surviving members of `expandPartSpaceRepeat`, as `src/internal/part-model/resolvePartSpace.ts` does.
- Approximation: Inapplicable. Paths and ordinals are discrete.

`src/environment/AutoMovieGeometryEnvironment.test.ts#locates %i keyed spaces in one declaration scan and follows replacement sources` compares ordinals and source paths with the enumeration of 8 and 16 keys in both orders. Both sizes passed. No case gives a wrong prefix or a number out of range.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared function owns the child and member indexes of one space and keeps nothing outside itself, so an edited space needs a new reader and a restored one gives its first answers again. The case above expects no key read before demand, at most N reads for N lookups through one reader and more than N through fresh readers. `src/internal/environment-runtime/prepareRepeatSelection.ts` prepares one member reader for each repeat and binds quantities only for a count or span that is not literal.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareReplacementPaths

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/part-model/prepareReplacementPaths.ts` turns authored repeat selections into literal occurrence paths for one space. Compiler reads it in `packages/compiler/src/internal/session/part-model/bindRidingSupports.ts`, `packages/compiler/src/internal/session/part-model/checkStagedEnvironmentLimits.ts` and `packages/compiler/src/internal/session/part-model/stagePartScene.ts`, and Film in `packages/film/src/internal/staged/prepareStagedScene.ts` and `packages/film/src/internal/staged/prepareReplacementLookup.ts`. A placement without a space or a selection keeps its path. Space admission owns the findings of a repeat, and each consumer reports a placement that it cannot match.

Compiler's `packages/compiler/src/internal/session/part-model/resolveStagedReplacements.ts` passes the projected environment space through `prepareReplacementPaths.ts`. The public reader and both internal path operations accept the read-only projection, including keyed replacement spaces. They read names, keys, ordinals and copies without copying or modifying any mesh arrays. The shared type pass that reported the previous writable-array requirement predates this change.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Preparation expands nothing. N placements that address R repeated declarations expand each of the R once, where N separate readers expand N times.
- Shape construction: Inapplicable. The path selects an occurrence that the space resolver has assembled.
- Spatial queries: Applied to names. The scan of a sibling list resumes at the next unread name, so all lookups in a list of S names read at most S, where a scan for each of N placements reads up to NS. A list with one entry is compared directly.
- Coupling: Applied. Each selection decides the next space through its keyed override or default child, and a copied placement consumes the last one.
- Numerical decisions: Applied. An ordinal addresses the surviving keys of `expandPartSpaceRepeat`. A generated repeat stays compact and derives the requested key alone, so a repeat of 2³² − 1 members allocates none of the others.
- Approximation: Inapplicable. Paths match exactly or not at all.

`packages/compiler/src/internal/session/part-model/bindRidingSupports.test.ts` expects one expansion for all passengers of a cabin and compares each rider with its carrier. The expectation agrees with the source as read. The case has not been run on it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned function alone owns its maps of paths, expansions and names. Each is created on first demand and holds at most one entry for each placement, repeat and scanned name. A repeated placement returns the same array. A new reader shares nothing with an old one, so neither an edit nor its undo can read stale paths. `packages/film/src/internal/staged/prepareStages.ts` keeps one reader for the stages of a space instead of preparing it for each query.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.replacementPath

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The operation passes one placement to `src/internal/part-model/resolveOccurrencePathForReplacement.ts` with the public repeat expander. `prepareReplacementPaths.ts` resolves every placement of Compiler and Film through the same function, so a single and a prepared request cannot differ. Without a space or iterations the given path passes through. The direct form answers one placement and keeps no reader. It reads names, keys and ordinals of any space, whatever its parts are.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Only names, enclosing repeats and the addressed copy are read. A direct path expands nothing. For a generated ordinal, `partSpaceRepeatCount` gives the range and one key is built where a full expansion builds K.
- Shape construction: Inapplicable. The answer is a list of names.
- Spatial queries: Inapplicable. Names and literal keys decide identity, and a slash stays part of its segment.
- Coupling: Applied. An ordinal selects its key before the search enters the keyed override or default child. An expanded path keeps its literal key once.
- Numerical decisions: Applied. Direct and prepared requests share the count and span rules of `expandPartSpaceRepeat`. An ordinal out of range gives no key.
- Approximation: Inapplicable. The selection is discrete.

A terminal copy key is appended only while one ordinal and one place name remain, so a path that already names its copy keeps its suffix. The Compiler case of riding supports selects a cabin by its ordinal. The unrun case `src/internal/part-model/prepareReplacementPaths.test.ts#direct and prepared paths follow a projected space through keyed overrides and edits` requires both forms to select the literal bay key and generated row key. It retains the earlier reader through edit and undo and requires the unmodified sibling to omit the row key.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One request computes only the selections it visits and keeps nothing. Callers with several placements bind `prepareReplacementPaths`, which owns the expansions. No map is accepted from a caller, so no key of an edited space can survive.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.applyChoices

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/applyEnvironmentChoices.ts` writes resolved choices into a declaration along literal child and repeat keys. `packages/compiler/src/internal/staging-compilation/evaluateEnvironmentAxisChanges.ts` and `packages/film/src/internal/staged/prepareEnvironmentTimelines.ts` call it, and staging owns the times of the events. A path that names no layout leaves the declaration as it is.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Only the chosen layout changes. No model, solid or mass is read.
- Shape construction: Applied. The copy precedes any construction and builds no face.
- Spatial queries: Inapplicable. Literal keys select the layout.
- Coupling: Inapplicable. The caller supplies resolved choices and leaves no unknown.
- Numerical decisions: Inapplicable. The keys are strings.
- Approximation: Inapplicable. Values outside the path keep their identity.

`src/internal/environment-runtime/applyEnvironmentChoices.test.ts#changes one literal member layout without copying %i siblings` expects the identity of every sibling at 8 and 16, also under the key `__proto__`. Both sizes passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Only the arrays and objects on the way to the selected layout are copied, and Geometry keeps nothing. The case above counts no copied sibling, where a whole copy makes N, and compares the original after undo. Film owns the layouts of one production in `prepareStages.ts` and asks again only for changed choices.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.install

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/installEnvironment.ts` registers source discovery, element lowering, layout and the queries of a place in the caller's registry. Compiler installs it once in `packages/compiler/src/internal/session/productionServices.ts` and publishes its queries to productions, stagings and Film. Selection precedes model discovery, and `selectFurnishing` follows dependencies after overrides. `src/internal/environment-runtime/ENVIRONMENT_KINDS.ts` and `src/internal/environment-runtime/environmentObject.ts` overlay the choices of a copy through one `src/internal/part-model/copyUseOf.ts`.

The kinds of content are data of the registry, so a caller adds its own without a branch here. Geometry owns no wave law. Compiler passes the law of Physics through `packages/compiler/src/internal/session/prepareEnvironmentWaves.ts`, and a link route tells what the waves of the waters on its way told. Names that a declaration states select only its own entries. `installEnvironment.ts`, `src/internal/environment-runtime/prepareRoomFaces.ts` and `src/internal/environment-runtime/placedJoints.ts` look up the finish of a moving part, the finish and substance of a wall face and the rest of a joint that way. A part named `constructor` or `__proto__` could select an inherited member before.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Appearance is separate from element lowering, so a repaint lowers nothing. `src/internal/environment-runtime/environmentElementResults.test.ts#lowers one element after one edit` and `src/internal/environment-runtime/installEnvironment.test.ts#reuses untouched environment elements through installEnvironment on move, repaint and undo with fresh parity (#8793)` count lowerings against fresh installations.
- Shape construction: Applied. `prepareGroundShapes` leaves out height graphs under vertical decks, `bindOpeningSizes` cuts the wall without resizing the placed filling, and `layPassage.ts` measures the clear ends once for each installed opening. An opening driven by a ball joint is measured at the coordinates of its posture row, where names of the product axes read it at rest. `src/internal/environment-runtime/sweepRings.ts` lays a swept section with the mitred corners of `src/internal/sweep-form/mitreRings.ts`, so both stretches at a corner keep the whole section, and the walls and the cut into a host share these rings. Projection carried the section before. It turned upside down beyond a right angle and changed its area at every uneven corner. A corner too sharp for its section is told at its station.
- Spatial queries: Applied. `collisionIndex` serves solids, ground, rooms, links and water. Each index encloses its members with outward bounds and keeps declaration order. `src/internal/environment-runtime/collisionIndex.test.ts#an index reads each shape once and finds what a plain scan finds, in the order given` compares it with a scan. `src/internal/environment-runtime/slabReleases.ts` combines the areas of a liftable piece and a room face or another cut only where their outlines meet, and a piece inside a face without holes needs no area at all. It combined every pair before. `src/internal/environment-runtime/prepareRegionOverlap.ts` gives no volume once a nearly vertical facet rises beyond binary64.
- Coupling: Applied. The static layout precedes the pose, its routes, sights and media. Furnishing that needs an interior, a threshold or a prop takes part in one joint layout. A closed connector enters neither search of `planLinkRoute`. A passage waits for the entries at its ends and stops. `hasEntryCycle` in `src/internal/environment-runtime/environmentElementResults.ts` passes over an end that is null or absent, where it threw before and the whole place was lost. Both the element path and `src/internal/environment-runtime/environmentLayout.ts` read the ends through `src/internal/environment-runtime/passageEnds.ts`. It tells each missing or unknown end at `content.from` or `content.to`, also when both fail, and leaves out that passage alone. The search for fitted openings in `installEnvironment.ts` skips such an end, so the routes of the other passages remain.
- Numerical decisions: Applied. Ranges are compared as they are stated, and only overflowed arithmetic is compared with infinity. Contact is decided by the weld distance of the coordinates that take part, in `src/internal/environment-runtime/joinRegionFaces.ts`, `src/internal/environment-runtime/lowerHostOpenings.ts`, `src/internal/environment-runtime/terrainPatches.ts` and the filling of an opening. Fixed lengths decided it at every scale before. `src/internal/environment-runtime/subtractHostCells.ts` cuts upright boxes by their exact intervals and every other solid by the planes of the cutter. Each corner is asked once for its side of a plane. The sign is exact and its size measures nothing, so `src/internal/surface-tree/prepareCrossingShare.ts` gives the place on an edge, rounded once. The plane of a face comes from the widest triangle of its fan, since the first three corners can lie almost on one line and lean the plane. `src/internal/environment-runtime/environmentCarrier.test.ts` states stationary knots, adjacent parameters and curvature that overflows.
- Approximation: Applied. `src/internal/environment-runtime/carrierBends.ts` divides a course until the bound of its second derivative times the squared interval over eight meets the drawing limit of 0.001 m. The bound includes the twist about the heading that a course outside one plane adds. An exhausted division is told as unresolved.

The planar carrier fixture states zero twist. No case has an opening on a ball joint, a course outside one plane or a part with an inherited name. No case in this package lacks an end of a passage. The two `Feature.passage reports a missing end and keeps the other passage` cases in `packages/environments/src/internal/test/missingSources.test.ts` passed for either end and for both ends together in an outer layout and a nested space. They check finding order, the surviving links and undo. `src/internal/environment-runtime/releaseSlabs.test.ts#a second overlapping slab cut has a located fault and leaves its valid sibling` states an overlap of two pieces. No case has a piece beside a hole, flush with an edge or touching another piece.

`src/internal/environment-runtime/subtractHostCells.test.ts` compares both cuts, upright and turned, with the full Boolean of `src/geometry/solid/AutoMovieGeometrySolid.ts` for overlaps, common planes, holes, a void and a parted host. It reads the volume and the middle of every cell between the planes of the boxes. Two further cases state a hole of 2^-10 m in a host of 8 m and a face whose first corners lie almost on one line. `src/internal/environment-runtime/sweepRings.test.ts` states the section across each stretch of four paths, a corner too sharp for its section, two corners that fold the stretch between them and stations that fall together. The path is straight between its stations, so one ring at each station holds the walls exactly. `src/internal/environment-runtime/hollowRetained.test.ts#keeps a bent passage unchanged when its section starts on another corner` and `src/internal/environment-runtime/enclosedRegionReaders.test.ts#preserves the bent sweep volume under section rotations and winding` expect 19/6 m³ from the course of the centroid. They expected 2.8 m³ of the distorted section before. These cases passed. At a return gap of 0.5 m the inner mitres coincide. `buildEnclosedRegion.ts` keeps two triangular walls and drops the vanished wall. `src/internal/environment-runtime/sweepRings.test.ts#keeps the two triangular walls when the inner mitres meet exactly` measured 13.5 m² and 1.625 m³, with the same volume summed independently over tetrahedra. The exact crossing cost and the unrepaired baseline remain unmeasured.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`RetainedSnapshot` holds the state of one installation, and Compiler decides how long it lives. Solids, drawings, the link graph and the water query are prepared at their first request and belong to the state that they read. The published models of a space are read lazily, and a finding that several entries share is told once. E fitted ends on D installations prepare at most D section readers.

`src/internal/environment-runtime/environmentLayout.ts` prepares the bounds reader of each source solid once in one layout, so copies of a model share it. For a local definition it also keeps these readers by the geometry that it publishes, as `shapeBounds` of `src/internal/environment-runtime/IEnvironmentState.ts`. `projectStateToWorld` in `src/internal/environment-runtime/environmentElementResults.ts` reads that table for each other frame of the definition and leaves it unchanged. It measures a solid that the table lacks directly, and builds ground shapes again from their patches. No case counts these preparations for turned copies of one child, distinct children or a pure move, or compares the kept readers with fresh bounds.

The query `environment.solids` in `installEnvironment.ts` hands the tree of the solids of one version to the next version of the same environment. At its first question, `src/internal/environment-runtime/collisionIndex.ts` compares the bounds of the new rows with those that the tree was built from. Equal lengths require one pass by ordinal. Otherwise the common prefix and suffix delimit the replaced run. If each of the removed and added sets fits one leaf of 12 and contains fewer than half the current rows, the query discards removed hits, shifts suffix ordinals and merges direct hits in declaration order. Every other version of more than 12 rows builds its own tree, and a version of 12 or fewer needs none. Each version is compared with the tree itself, so edits form no chain, and the tree of an earlier reader is never written. Rows that have equal bounds can be distinct objects. The answer uses current shapes even for unchanged bounds. Before, only poses shared a tree, by the identity of their rows, and every edit of a declaration built a new one.

Portals and links belong to one version. Its adjacency is bound at the first route and reads nothing of the version before, so a bridge that was removed or moved cannot remain in it. `src/internal/environment-runtime/collisionIndex.test.ts#borrows one tree for copied, inserted, removed and restored rows and answers with the current ones` compares 12, 13, 32 and 64 rows with a plain scan. `src/internal/environment-runtime/installEnvironment.test.ts#bridges that are removed, added, moved and narrowed change solids and routes on one tree` compares solids, graph and route with fresh installations and reads every earlier version again at the end. Reordering the two equal detours reverses which wins. The case compares the ordered `onLinkOpened` calls with a fresh installation and checks that each active bridge opens at most once per search. In the index suite, `checks each copied row once and rebuilds at half the rows or beyond one leaf` bounds reads of the minimum x coordinate by one per row plus one per replacement at 24 and 48 rows. These cases passed locally. Allocation bytes and internal tree visits remain unmeasured.

`src/internal/environment-runtime/environmentCarrier.ts#readDoors` uses the resting and declared open extents to place the landing wall. The sampled pose determines the leaf and its free passage. Using that sample to place the wall previously produced inconsistent wall positions as one leaf swung. `packages/environments/src/internal/test/declarationFaults.test.ts#Layout.lift moves only the supplied door at the occupied landing` exercises two landings with both inline and supplied models. The focused case passed after the repair, including unchanged placement frames for both doors, the landings and the walls.

An edit changes the key of the elements that it reaches, so the others are read again and not lowered. `src/internal/environment-runtime/environmentElementResults.test.ts#limits digests to structure and output keys across independent edits` and `src/internal/environment-runtime/installEnvironment.test.ts#pose shares path lookups across seeks and isolates edits and undo` state edits and undo against fresh results. `src/internal/environment-runtime/installEnvironment.test.ts#public AutoMovieGeometryEnvironment.install reuses lazy indexes and linkRoute graph across repeated queries` states one build for repeated queries. Two installations share nothing.

The water query of a place keeps what the waves of each water told and repeats it to every depth that is read there, so the findings of a route do not depend on earlier routes. `linkRoute` collects them by identity: a finding is told once for its water, however many links cross it, and equal reasons of two waters stay apart by their segments. In `src/internal/environment-runtime/installEnvironment.test.ts`, `tells each finding of one water once over two doors, on every read, edit and undo`, `keeps equal findings of two waters apart by the water that they are about`, `refuses a door whose waves are unknown and tells why beside what the other water told` and `tells a missing wave law once for a water that two doors cross` state this through the public installation with an analytic law. They pass on this source.

`src/internal/environment-runtime/buildEnclosedRegion.ts` places each of P rings with S corners once. `enclosedRegionKind.ts` registers the cut on the layout builder. `applyHollowedHostCutouts.ts` asks for it only for a mass host. `sweepCells.ts` maps source indices from triangulation back to the wall corners and partitions them once for all hosts. This saves P ring builds and PS placements per host. `src/internal/environment-runtime/sweepRings.test.ts#uses the wall corners for every cut of a %i-station passage` passed at 4 and 8 stations. Both cuts read the path zero times and used the same vertices as the walls. Rebuilding read at least P coordinates.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.evaluateSights

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/environmentSight.ts` answers which share of a target a place sees through its openings, for any regions and obstacles that the caller resolves. The installed environment reaches the same function for the sights that a declaration demands through `src/internal/environment-runtime/evaluateDeclaredSights.ts`, and `packages/film/src/internal/staged/prepareStages.ts` asks it for each stage. The limits of a demand come from its declaration.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Without demands no region is resolved, which `src/environment/AutoMovieGeometryEnvironment.test.ts` counts as zero.
- Shape construction: Inapplicable. The query reads the portals and obstacles it is given.
- Spatial queries: Applied. Cones between a place and its target reject obstacles before any ray, and more than one demand shares an index. `src/internal/environment-runtime/environmentSight.test.ts#counts obstacle visits for independent booths` bounds the visits. `src/internal/environment-runtime/environmentSight.test.ts#certifies an unobstructed target quad in one whole-frustum test without per-cell obstacle rays` expects no ray for a target that one test decides.
- Coupling: Applied. The demands are independent and share only prepared obstacles.
- Numerical decisions: Applied. A cell of the target counts as clear only when one cone holds all its corners and every candidate obstacle is separated from it. It counts as blocked only when every cone is separated or one convex obstacle stops the rays to all four corners. Any other cell stays open. A box and a ball stop a ray by one rule. Where the eye touches or lies in the solid, the middle of the ray's chord through it decides, so matter hides what lies behind it and a ray along a face stays free.
- Approximation: Applied. A grid of rays estimates the share, and the open cells separate its lower from its upper bound. A demand between the two bounds stays undecided, which `src/internal/environment-runtime/environmentSight.test.ts#leaves a missed slit undecided` states.

`src/internal/environment-runtime/environmentSight.test.ts#distinguishes looking into a solid from looking along its face at %i m` passed at 0 and 10,000 m. It checks a box and a sphere, point and area targets, and rays from inside, on and beyond the surface. The sight through openings also passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call prepares each obstacle at most once and shares it between all demands. The index is built only for more than one demand, since one reads each obstacle once in any case. Nothing survives the call. The public suite states equal answers for a moved and restored target. `prepareStages.ts` keeps the answer of a stage and asks again only for another stage.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.checkBackdropDistance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`checkBackdropDistance` in `src/internal/environment-runtime/environmentSight.ts` measures a path of straight pieces against a box and names the intervals that come nearer than a stated limit. `packages/film/src/internal/inspection/checkShotBackdropDistance.ts` calls it for the camera of a shot. The operation knows points, times and a box. The limit is the declared viewing distance of the backdrop.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A piece whose lower bound lies beyond both the limit and the nearest distance so far is not solved.
- Shape construction: Inapplicable. The answer is a distance and its intervals.
- Spatial queries: Applied. The six planes of the box split a piece into at most seven parts, each with a quadratic distance.
- Coupling: Applied. Each part is solved in closed form, and touching intervals merge afterwards.
- Numerical decisions: Applied. The path and the affine distances determine their own scales. The limit is converted only for the interval test. If its square vanishes, the comparison uses distance in metres. Convexity places the entire stretch below the limit when both ends lie below it, including an infinite limit. If rounding closes a grazing interval, the nearest instant remains.
- Approximation: Inapplicable. The path is straight between its samples, and time is not sampled.

`src/internal/environment-runtime/environmentPublicRemediation.test.ts#checks backdrop distance across 2^-40 and 2^600 scales and separated high-time breaches` states interval ends within 1e-12, a tangent path without an interval and two intervals 1e-5 s apart. That case passed. The same file checks `keeps a backdrop crossing of half-width %s when the viewing limit squares to zero`, `preserves one metre of backdrop clearance under a limit of %s` and `retains a grazing backdrop breach when its ends round to the same time`. The plane at 2 s was missed under 2^-600 and the one-metre gap measured zero under 2^600 before the repair. Both now pass, as do the positive-width box, the infinite limit and the grazing pass. Film also passed `packages/film/src/internal/inspection/shotSightAndBackdrop.test.ts#reports the interval and distance when a camera path nears a backdrop`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One pass over the path answers one request and nothing survives it. Film asks once for each shot and backdrop, so a prepared path would serve one probe. The public suite states equal answers for an edited and restored path.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.bindPartSpaceQuantities

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/part-model/bindPartSpaceQuantities.ts` binds the named values, draws and expressions of a space and applies its composed scale through `src/internal/part-model/scalePartSpacePayload.ts`. `src/internal/part-model/resolvePartSpace.ts` and `prepareRepeatSelection.ts` read it in Geometry and `packages/compiler/src/internal/session/part-model/bindPartSpace.ts` in Compiler. A name that a declaration states, such as `seed`, selects an entry and never a field of the schema.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The pass changes metric payloads and the scales of embedded uses without a mesh or a mass. An identity scale returns the given layout.
- Shape construction: Applied. The scale composes onto a replacement use, and a model reference stays opaque, so no model is built or scaled here.
- Spatial queries: Inapplicable. Literal names decide which entry applies.
- Coupling: Applied. A keyed row takes two literal levels and an outline relation one before model fields are read, so a nested use scales once.
- Numerical decisions: Applied. `evaluatePartExpression` and `drawModel` decide expressions and draws. An invalid scale is reported where it is stated.
- Approximation: Inapplicable. Nothing is fitted.

`src/internal/environment-runtime/environmentPublicRemediation.test.ts#binds deep part-space chains linearly and handles exact repeat span floors` binds chains of 64 and 128 levels, for which the memo tables hold one entry for each level. The focused case passed. No case states a replacement called `seed` on both paths.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call visits each distinct subtree once. A caller can pass the result of an earlier call as `previous`, whose table of pure scales is stated in the result, so no table is hidden. The traversal copies only what changes, and an unchanged subtree keeps its identity. `setOwnProperty` keeps an own entry named `__proto__`. The public suite binds a bound space again and expects the same space.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.expandPartSpaceRepeat

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/part-model/expandPartSpaceRepeat.ts` returns the surviving literal keys of a repeat in order, with findings relative to the relation. Compiler reads it in `packages/compiler/src/internal/session/part-model/applySpaceSlots.ts`, `packages/compiler/src/internal/session/part-model/bindPartSpace.ts`, `packages/compiler/src/internal/session/part-model/collectSpaceControlLimits.ts` and `evaluateEnvironmentAxisChanges.ts`, and Geometry in `resolvePartSpace.ts` and `environmentInput.ts`. All of them take the same members for one relation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A full expansion emits K keys and no model. `src/internal/part-model/partSpaceRepeatCount.ts` gives the count alone, so a check of one generated member builds no key of its siblings.
- Shape construction: Inapplicable. Assembly builds the children.
- Spatial queries: Inapplicable. Membership is literal. A blank or repeated key keeps its source index in the finding.
- Coupling: Applied. The count of a span follows from its length and spacing together, and each invalid dimension is told alone before the division.
- Numerical decisions: Applied. A quotient that rounding could have raised to an integer is compared exactly on the common binary64 grid of length and spacing. A quotient that is no integer cannot have crossed one.
- Approximation: Inapplicable. The floor is exact.

`src/internal/environment-runtime/environmentPublicRemediation.test.ts#binds deep part-space chains linearly and handles exact repeat span floors` expects 9 members of 1 over binary64 0.1 and 2 of 0.3 over 0.1, which follow from the exact products, and the repeated and blank keys. The focused case passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call returns a fresh list and keeps nothing. Callers with many ordinals bind `prepareReplacementPaths` or `preparePlacementIterations`, which hold one compact expansion for each repeat. The public suite states equal keys after a count was edited and restored.

The read-only repeat projection preserves the identity used by the prepared reader. `partSpaceRepeatCount` takes only the projected count and span. The nested case in `src/internal/part-model/prepareReplacementPaths.test.ts` selects the third generated row through an explicit outer key. The case awaits execution.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareLoadedDeck

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/loadedDeckGround.ts` turns the world nodes of a loaded deck into walkable patches and collision shapes. The nodes can come from any solver, and Geometry imports none.

A staged route whose `onto` names a hanging deck asks for it. `packages/kinematics/src/internal/way-playing/heightsOfWay.ts` states the deck to `AutoMovieKinematicsPathLaying.lay`, and `packages/kinematics/src/internal/path-laying/settleDeck.ts` settles the cord with the load at each place through Physics. It passes the width and the settled places here, reads `ground` between them, and gives the ground geometries of `shapes` to the way as its heights. The operation receives neither the cord nor the load, so nodes from another source get the same answer. `src/internal/route-plan/loadedSurfaceRoute.test.ts` states nodes from an equation of its own.

How far the straight ground between two places misses the deck under a moving load is a question for the caller, which tells it as `undecided`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The solids and their digests are built at the first read of `shapes` or the first `route`. `settleDeck.ts` prepares each bay of its search once as a deck of two nodes and reads the solids of the final bays alone, so a bay that is divided builds none. A bay without a usable horizontal run is told and left out while the others stand. A run beyond binary64 counts as unusable.
- Shape construction: Applied. Each bay has four corners and one height field of two by two, which holds its plane exactly. The solids take the prepared patches and measure no bay again.
- Spatial queries: Applied. `src/internal/environment-runtime/environmentGround.ts` indexes the patches once, and `src/internal/route-plan/askRoute.ts` plans over the shapes.
- Coupling: Applied. The bays are independent.
- Numerical decisions: Applied. A field starts at the corner of its own bay, so a distant deck keeps its small heights, where the intercept of a plane at the world origin would cancel them.
- Approximation: Inapplicable. The surface of a bay is a plane.

`src/internal/environment-runtime/environmentPublicRemediation.test.ts#avoids far-origin cancellation and rejects loaded decks without a bounded width` states a height at 2^50 m within 1e-12 m and refuses widths of 0, -2 and infinity. The focused case passed. `src/internal/route-plan/loadedSurfaceRoute.test.ts` expects no digest after a height and one for each bay after the first read of the solids, at 20 and 40 bays. That case passes on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One preparation builds the patches and the ground index, and every later request reads them. The first read of the solids keeps them for the later ones. `src/internal/route-plan/loadedSurfaceRoute.test.ts` expects a probe to read no patch boundary again at 20 and 40 bays, and a second read of the solids to return the same list without a digest. Two preparations share nothing, so changed nodes need a new reader and restored nodes give the first answers again. `settleDeck.ts` prepares only the bays that a division has made and keeps the readers of the others.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.ILoadedDeckReader.ground

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`ground` reads the height of a prepared deck at a point through `environmentGround`, which also answers for every installed place, and gives nothing beside the deck. `packages/kinematics/src/internal/path-laying/settleDeck.ts` reads it in the middle between two settled places and compares the height with the rest of the cord there. A miss beyond the tolerance of the route divides the bay, and so does a missing height, which marks a bay that was left out. The query takes a point and a space, and knows no cord, load or route.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A probe plans no route and builds no patch, solid or digest.
- Shape construction: Inapplicable. The query reads prepared patches.
- Spatial queries: Applied. The index of the preparation selects the patch, and `src/internal/route-plan/loadedSurfaceRoute.test.ts` expects no further read of a boundary at 20 and 40 bays.
- Coupling: Inapplicable. One patch decides the height.
- Numerical decisions: Applied. The height is read in the axes of the bay, which the distant case above states within 1e-12 m.
- Approximation: Inapplicable. The field holds the plane of the bay exactly.

The distant probe and the loaded bridge cases passed, including the boundary reads at 20 and 40 bays.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Every probe reads the index that `prepareLoadedDeck` built and stores nothing. `settleDeck.ts` probes the reader of each bay once, in the middle. The distant case repeats a probe and expects the same height.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.ILoadedDeckReader.route

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`route` takes a body, a start, a goal and optional obstacles and returns a way over the prepared deck, or every finding that prevents one. The deck comes from places that any solver has settled, so a hanging bridge, a net and a gangway differ only in their nodes and bays. The search is a static query over binary64 ground and solids and runs no load or motion, so it belongs to Geometry. `askRoute.ts` answers it and also `environment.route` of an installed place, whose ground can be a floor, a stair or terrain. Obstacles of the request join the shapes of the deck. The planner reads heights, solids and the body, and has no rule for a deck.

`packages/kinematics/src/internal/path-laying/settleDeck.ts` settles a deck under its load and reads `ground` and `shapes` of the same reader, since a staged route states its own pieces. `src/environment/AutoMovieGeometryEnvironment.test.ts` states ways over a deck with and without an obstacle.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Without obstacles the request passes the prepared shapes as they are. `askRoute.ts` tells a missing shape, contact and course together.
- Shape construction: Inapplicable. The planner reads prepared shapes.
- Spatial queries: Applied in `src/internal/route-plan/planRoute.ts`. The first direct goal precedes all later ties, and the remaining planar distance orders the queue without overestimating. `src/internal/route-plan/planRoute.test.ts` bounds the height reads for 8 and 16 spacings at 23 and 40 with all final samples, where its control used 57 and 90.
- Coupling: Applied in `src/internal/route-plan/prepareRouteBody.ts`. Centred contacts make the support of a round body independent of its heading, so a turn changes only its rotation.
- Numerical decisions: Applied in `src/internal/route-plan/prepareRouteGround.ts`. The strict interior of an axis-aligned rectangle needs no ray test. Holes, rims and skew outlines keep the general test.
- Approximation: Applied in `src/internal/route-plan/prepareRouteLegs.ts`. The final measurement keeps half the stated gap between its samples and refines the clearance between them. `src/internal/route-plan/prepareRouteLegs.test.ts` expects four coordinate reads for two contacts over 16 and 32 full steps, where its control used 282 at 16.

The direct route and contact counts passed. In `src/internal/route-plan/planRoute.test.ts#reads rectangular interiors without revisiting the ring and still checks holes and rims`, the skew edge from (2, -2) to (1, 2) has x = 1.5 - z/4. The earlier counter expected a fresh read of the input at a miss. `src/internal/world-surface-height/prepareSurfaceContainsPoint.ts` copies the coordinates at preparation. The revised case passed with reads at preparation and none across 16 and 32 sets of probes on the edge and a quarter metre to either side.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each request reads the shapes that the preparation builds once at their first read, and leaves them unchanged. A list with obstacles belongs to its request. The public suite states the first route again after an obstacle was removed.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareLinkRouteGraph

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/prepareLinkRouteGraph.ts` binds the portals and links of one graph for searches by portal or space. `installEnvironment.ts` prepares the graph of a place with its fitted openings and answers every `linkRoute` of a production from it, and `planLinkRoute.ts` prepares one for a caller without a handle. The index reads names, supports and order, not what a link stands for.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. One pass over P portals builds both lookups. The rows of outgoing links are built once at the first search, so N trips scan L links once instead of NL. An unknown end or a finished trip builds no row.
- Shape construction: Inapplicable. The rows refer to the given links.
- Spatial queries: Inapplicable. Names select a portal. A row keeps its links in declaration order and in one bucket for each support, chosen by the first section that is no floor. A link to an unknown portal has no row.
- Coupling: Applied. The body, open connectors, sites and depths decide admission later and cannot change the static order.
- Numerical decisions: Inapplicable. The index compares no measure.
- Approximation: Inapplicable. No path is estimated.

`src/environment/AutoMovieGeometryEnvironment.test.ts` compares routes from the prepared handle with a fresh graph at 16 and 32 links and after an edit. The public case passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The public suite expects no scan of the links before demand and one across 16 and 32 trips. The frozen handle serves only the graph that it was made from, so an edited graph is read again and the restored one reads its first rows. The installation keeps one handle for each fitted state. `src/internal/environment-runtime/installEnvironment.test.ts#bridges that are removed, added, moved and narrowed change solids and routes on one tree` states that an edited installation finds the routes of a fresh one. It passes on this source.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.planLinkRoute

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/planLinkRoute.ts` searches a graph of portals against the travel manners of a body and returns the pieces of a route or ordered findings. `installEnvironment.ts` calls it for the link routes of every place with the fitted clearances and the state of each opening. The limits of slope, step, gap, turn, reach and depth are those of the given body. The search tells which connector fails and leaves the clearance of a moving body to Physics.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A closed connector is dropped before a trial, so it reads no site or water and notifies nobody. Each of A distinct links that searches examine is tried once in a request.
- Shape construction: Inapplicable. The fitted ends supply width and height without a wall or a joint.
- Spatial queries: Applied. A heap relaxes the portals that can be reached. The strict search visits only the buckets of supports that the body has.
- Coupling: Applied. Both searches share the trial of a link. Limits that depend on the way before a link, such as an open gap or a shared bend, stay part of the searched state, and a dominated state is dropped.
- Numerical decisions: Applied. A limit is inclusive and is compared before any excess is formed. A depth interval across the limit stays unresolved, and one above it is a breach. A length beyond binary64 is told as such and not as a missing connection.
- Approximation: Inapplicable. The sections are tested as they are stated.

`src/internal/environment-runtime/planLinkRoute.test.ts#orders route breaches before length and minimizes distance at the winning threshold`, `src/internal/environment-runtime/planLinkRoute.test.ts#uses inclusive physical limits independently of mesh welding` and `src/internal/environment-runtime/planLinkRoute.test.ts#skips unsupported route reads in diagnosis and shares site and depth trials` state routes, limits and reads. All three passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Trials belong to one request, since sites, depths and openings belong to its instant. The graph is read again only without a handle for it. `src/internal/environment-runtime/planLinkRoute.test.ts#rebuilds changed connectivity and preserves ordered detours across portal and link edits` states edits, and the public suite states equal answers of a retained and a fresh handle after undo.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IPlanLinkRouteProps.resolveSite

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The optional callback supplies the world point of a named contact site to a section that is climbed by holds. The installed place resolves its own sites, and `linkRoute` passes a caller's resolver on for sites that move. `planLinkRoute.ts` knows only the points, so a ladder, a rail and a rock face need no branch. A site without a point refuses the link as `missing-site`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A closed connector and a section without holds ask for no site. A section asks for its sites in order.
- Shape construction: Inapplicable. The callback returns points.
- Spatial queries: Inapplicable. The nearest site could be another hold, so names decide.
- Coupling: Applied. The holds of a trial give its reach and its length together, and two sections that share a rung read it once.
- Numerical decisions: Applied. The reach between two holds is compared inclusively with the limit of the body.
- Approximation: Inapplicable. A missing site is refused and not interpolated.

`src/internal/environment-runtime/planLinkRoute.test.ts#resolves each shared rung once per directed crossing and refreshes moved sites` counts the reads, and the public suite states the refusal. The selected rung and public callback cases passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A trial keeps its resolved holds for the ranking of the same request. The next request asks again, so a moved site is never stale. The case above states both.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IPlanLinkRouteProps.fluidDepth

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The callback supplies the depth of the fluid along a section. The installed place answers it from its water query, and a caller of `linkRoute` can state its own, such as a depth at a later second. The planner compares the depth with the manners of the body and knows no water.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The depth is read at the first manner with a limit and shared by all manners of the section. A section without such a limit and a closed connector read none.
- Shape construction: Inapplicable. The callback returns a number or an interval.
- Spatial queries: Inapplicable here. The reader of the water searches it.
- Coupling: Applied. Each section has its own depth, and the limit of the body alone decides on it.
- Numerical decisions: Applied. An interval passes when its upper end meets the limit, fails when its lower end exceeds it and is unresolved otherwise. An inverted interval states nothing and is read as unbounded.
- Approximation: Applied. No middle value replaces an interval, and `UnresolvedWaterDepth` stays apart from a missing depth.

The public suite states [0.4, 1], [0.8, 1.2] and [1.25, 1.5] against a limit of 1, and `src/internal/environment-runtime/planLinkRoute.test.ts#retains a depth bracket across manners and leaves unrelated callback errors intact` the shared read. Both cases passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The depth of a section and the trial of its link end with the request. The water reader belongs to the installed state. `src/internal/environment-runtime/installEnvironment.test.ts#installed door routes retain water depth across terrain edits and undo` states an edit and its undo for still water. `tells each finding of one water once over two doors, on every read, edit and undo` in the same suite states them for a swell of 0.125 m on 0.5 m of water, whose depth at both doors is 0.625 m, and asks the wave law once for each state of the place. It also expects that a caller's own depths ask no law. These cases pass on this source.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IPlanLinkRouteProps.onLinkOpened

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The observer learns each link that the strict search tries. `linkRoute` of an installed place passes it on, so a caller can measure the work of a search. It takes no part in the decision, and the planner has no other use for it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Without an observer nothing is called. Each distinct open link notifies once at its strict trial, after the supports of the body were checked.
- Shape construction: Inapplicable. The observer receives the link of the graph.
- Spatial queries: Inapplicable. The search decides the order.
- Coupling: Applied. The search for the least breach alone notifies nobody.
- Numerical decisions: Inapplicable. The condition is discrete.
- Approximation: Inapplicable. Every trial is told.

The public suite expects at least two notifications on its route of two links. The public callback case passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The observer belongs to its request. The prepared graph keeps neither the observer nor a history of trials, so a repeated request notifies in the same order.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.measureRoomFacesVolume

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/measureRoomAcoustics.ts` measures the volume and the surface of a space from its inward faces, whatever its shape. `packages/film/src/internal/sound-rooms/prepareSoundRooms.ts` asks it whether the stated faces of a sound room enclose a volume, and `src/internal/environment-runtime/prepareRoomLocator.ts` publishes the same measurement for compiled rooms. Sound levels and reverberation stay with Film.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. One pass over the faces sums both values. A space with an open side has no volume, and its sum is skipped.
- Shape construction: Inapplicable. The faces are given.
- Spatial queries: Inapplicable. Every face contributes.
- Coupling: Applied. The divergence theorem gives the volume in closed form.
- Numerical decisions: Applied. The first corner is the origin of the sum, so a distant room loses nothing by cancellation. A positive volume of any size encloses.
- Approximation: Inapplicable. The faces are flat, and the sum is exact for concave rooms and rooms with holes as well.

`src/internal/environment-runtime/environmentPublicRemediation.test.ts#defers volume in prepareRoomLocator, handles extreme scales, and avoids transient BVH in roomOfPoint` states a unit cube at 1e9 m within 1e-9 m³ and a cube of 2^-15 m within 2^-90 m³. The focused case passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A direct call keeps nothing. Film measures each stated room once at the first event without a named room and keeps the enclosed ones. It prepared an index over all rooms for that answer before. Readers with many probes use `prepareRoomLocator`, which measures a room once.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IRoomLocator.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`at` names the room that holds a world point. An inner room wins over the room around it, and the earliest declaration wins a tie. `prepareSoundRooms.ts`, `packages/film/src/internal/sound-rooms/preparePlaceAcoustics.ts` and `packages/film/src/internal/sound-planning/prepareProductionSoundSampler.ts` place emitters and listeners with it, for stated and for compiled rooms.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A miss measures no room and a hit only the room it names. The case of `measureRoomFacesVolume` expects no face read for a miss at 8 and 16 rooms.
- Shape construction: Inapplicable. The query builds no shape.
- Spatial queries: Applied. The index over the bounds of the rooms selects the candidates. The bounds reach out by the weld distance of their coordinates, so no room is lost whose faces hold the point.
- Coupling: Applied. Containment comes first and the order of nested rooms second.
- Numerical decisions: Applied. `src/internal/environment-runtime/regionAtPoint.ts` decides by the planes of the faces. `src/internal/environment-runtime/pointInBounds.ts` reaches out by the weld distance, where a fixed 1e-9 m could not be resolved at 1e7 m.
- Approximation: Inapplicable. No fit takes part.

`src/internal/environment-runtime/environmentPublicRemediation.test.ts#selects the first room on a shared wall in both room readers and air` passed for both declaration orders at 10,000 km. The prepared locator, direct query and air readers selected the first room on the wall and the corresponding neighbour a metre to either side. Both volumes were 64 m³.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Every probe of a locator reads one index, and the answer for a room is measured once. The case expects no further face read after the first hit. Changed rooms need a new locator, and an old one keeps the answers of its own rooms.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IRoomLocator.measure

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`measure` returns the volume, the surface, the faces and the open sides of a named room. `preparePlaceAcoustics.ts` derives the reverberation of every compiled room of a place from it. It publishes the answer of `measureRoomAcoustics.ts`, which `prepareSoundRooms.ts` reads for stated rooms, and adds no rule of sound.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A room is measured at its first request. The public suite expects no further face read for the second.
- Shape construction: Inapplicable. The faces are returned as they are.
- Spatial queries: Inapplicable. The name selects the room.
- Coupling: Inapplicable. The rooms are independent.
- Numerical decisions: Applied. The sum is the one of `measureRoomFacesVolume`, so both answer alike for one room.
- Approximation: Inapplicable. The faces are flat.

`packages/film/src/internal/sound-rooms/prepareSoundRooms.test.ts` states 125 m³ and 150 m² for a cube of 5 m and 720 m³ and 504 m² for a hall, each within 1e-6. The values agree with the source as read. The case has not been run on it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The frozen answer belongs to its locator and ends with it. The public suite expects the same object from repeated calls, and the Film case two prepared rooms for 8 and 16 events.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareRoomLocator

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareRoomLocator.ts` prepares the bounds of rooms and one index for many probes. `prepareSoundRooms.ts` gives it the stated rooms of a mix, and `preparePlaceAcoustics.ts` and `prepareProductionSoundSampler.ts` the compiled rooms of a place. It refuses rooms that hold each other in a circle. Which rooms count for an event is Film's choice, made before the preparation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Preparation measures no volume. The case of `measureRoomFacesVolume` expects no face read at 8 and 16 rooms with stated bounds.
- Shape construction: Inapplicable. The faces are given.
- Spatial queries: Applied. One index is built over the bounds of the rooms.
- Coupling: Applied. The preparation is separate from the probes.
- Numerical decisions: Applied. `src/internal/environment-runtime/boundRoomFaces.ts` takes extrema of the given corners, which are exact, and `src/internal/environment-runtime/roundedBounds.ts` widens them by their weld distance.
- Approximation: Inapplicable. No fit takes part.

The focused case passed at 8 and 16 rooms. Preparation and a miss read no faces. Two measurements after a hit returned the same summary without further reads.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each preparation builds one index and owns its measurements. Two preparations share nothing, so changed rooms cannot read old answers. `preparePlaceAcoustics.ts` prepares each compiled room at its first use, and `prepareSoundRooms.ts` keeps one locator for each set of stated rooms that is eligible for an event. Different sets need different locators, since an ineligible room must not hide an eligible one around it.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.roomOfPoint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/roomOfPoint.ts` takes regions and one world point and returns the innermost region that holds it and whether its walls close, or nothing outside all of them. Containment and volume of given faces are static spatial queries, which Geometry owns. The faces, open sides and nesting are the data of each region, so a house, a cave, a booth and a duct are read alike.

One question needs no index, so the operation answers it in one pass. `prepareRoomLocator` serves several places in one set of regions, as the sound readers of Film do in `packages/film/src/internal/sound-planning/prepareProductionSoundSampler.ts` and `packages/film/src/internal/sound-rooms/`. `src/internal/environment-runtime/regionAtPoint.ts` decides for both.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. One probe builds no index and measures only the room that wins. The case of `measureRoomFacesVolume` bounds the face reads at three for 8 and 16 rooms.
- Shape construction: Inapplicable. The query builds no shape.
- Spatial queries: Applied. The bounds of a room reject before its faces are read.
- Coupling: Applied. The order of nested rooms is the locator's.
- Numerical decisions: Applied. Bounds, containment and volume come from the helpers of the locator, so the two readers decide alike. `src/internal/environment-runtime/pointInBounds.ts` and the index of the locator widen the bounds by the same rounding of `roundedBounds.ts`.
- Approximation: Inapplicable. No fit takes part.

The public comparison with the locator passed, as did both orders of the shared wall in `src/internal/environment-runtime/environmentPublicRemediation.test.ts#selects the first room on a shared wall in both room readers and air`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One probe reads each bound once, which no index can repay. The function keeps nothing, and `prepareRoomLocator` serves several probes.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.orderRidingPlaces

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/orderRidingPlaces.ts` puts riding places after the places that carry them and tells a cycle with its members, while the places outside it keep their order. `resolvePartSpace.ts` orders the riding places of every compiled space with it, for ferries, lifts and cabins alike. It reads names only.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The order composes no frame.
- Shape construction: Inapplicable. The answer is a list.
- Spatial queries: Inapplicable. Names link the places.
- Coupling: Applied. The parent links alone fix the order, and one visit of each place finds it.
- Numerical decisions: Inapplicable. No number is compared.
- Approximation: Inapplicable. The order is exact.

`src/internal/environment-runtime/environmentPublicRemediation.test.ts#handles 2000-node riding chains iteratively and reuses order across instants` states a chain of 2000 places, and `src/internal/environment-runtime/orderRidingPlaces.test.ts#reports a riding-place cycle with its members and keeps outside places intact` a cycle. Both cases passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function keeps no state. The compiled space holds its order, which serves every instant until a parent changes, and `poseRidingPlaces` takes it as given.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.poseRidingPlaces

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/poseRidingPlaces.ts` composes the world frames of ordered riding places at one instant. The frame of a carrier can be relative to its parent or absolute. `packages/compiler/src/internal/session/part-model/createPartPlay.ts` and `packages/film/src/internal/reader/prepareRidingPlaces.ts` supply the carriers. How a carrier moves belongs to Kinematics.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Each place is composed once, which the chain case counts as 2000 compositions for 2000 places.
- Shape construction: Inapplicable. The answer is a set of frames.
- Spatial queries: Inapplicable. The order selects the next place.
- Coupling: Applied. A parent stands before its children, so one pass is enough.
- Numerical decisions: Applied. Rigid frames are composed directly, and an absolute carrier needs no inversion of its parent.
- Approximation: Inapplicable. Nothing is interpolated.

`src/internal/environment-runtime/orderRidingPlaces.test.ts#composes arbitrarily nested riding places once per instant and preserves interior distances` compares a heeled ferry with composed frames within 1e-12. The focused case passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The caller keeps the order and asks for one instant at a time. The function holds no frame between instants, so a restored carrier gives its first frames again. Compiler composes only the chain that carries the asked place.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IJoinedLinkState.portFrame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`portFrame` supplies the world frame of a port at the asked instant to `src/internal/environment-runtime/prepareJoinedEnvironmentLinks.ts`. `packages/film/src/internal/reader/prepareCrossingRoute.ts` answers with the frames of a moving place and `src/internal/environment-runtime/environmentLayout.ts` with those of a layout at rest. A port without a frame refuses its link by name.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A routed request reads only the ports of links that its ends can reach. The public suite expects two reads while an unconnected link stays unread.
- Shape construction: Inapplicable. The callback returns a frame.
- Spatial queries: Inapplicable. Names select the port.
- Coupling: Applied. Static portals are separate from the frames of an instant.
- Numerical decisions: Applied. The frame is used as it is given. `src/internal/environment-runtime/environmentLinks.test.ts#rejects a removed equal route endpoint until its moving frame returns` states an absent one.
- Approximation: Inapplicable. Nothing is interpolated.

The public case passed with two port reads. The moving endpoint case passed through removal and return.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A frame is read at most once within an instant and never kept for the next. `src/internal/environment-runtime/prepareJoinedEnvironmentLinks.test.ts#shares port and control reads only within an instant and keeps wide route ties stable` states both.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IJoinedLinkState.controlValue

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`controlValue` supplies the value of a named control at the asked instant. A link with a control opens only within its declared range, and without a value it is refused. `prepareCrossingRoute.ts` passes the controls of a shot on. The link reads the value and never moves the control.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Only a link with a control within reach asks for a value, which the public suite counts as one.
- Shape construction: Inapplicable. The callback returns a number.
- Spatial queries: Inapplicable. The name selects the control.
- Coupling: Applied. The value of a control is independent of the ports.
- Numerical decisions: Applied. Both ends of the range are admitted. `src/internal/environment-runtime/environmentLinks.test.ts#enforces exact inclusive semantic reach, control, and body limits without blanket epsilon (#8813)` states adjacent values.
- Approximation: Inapplicable. Nothing is interpolated.

The focused cases passed for the single control read and the inclusive limits with adjacent values.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A value is read at most once within an instant, including an absent one, and never kept for the next. The sharing case of `prepareJoinedEnvironmentLinks.test.ts` counts it.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IJoinedRouteAnswer.route

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`route` finds the shortest way between two portals of the joined graph of an instant through `src/internal/environment-runtime/routeJoinedSpaces.ts`. The answer of `at` and of `joinEnvironmentLinks` carries it, and `routeAt` runs the same search on the links that matter to its ends. The search reads costs and names of any joined spaces.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A route reads the links of the instant and judges none again.
- Shape construction: Inapplicable. The answer names connectors.
- Spatial queries: Applied. A heap ordered by cost and portal ordinal selects the next portal. `src/internal/environment-runtime/environmentLinks.test.ts#counts frontier work on a wide joined route` bounds its work.
- Coupling: Applied. The links are judged before any route of the instant.
- Numerical decisions: Applied. Equal costs fall to the lower ordinal, which the sharing case states.
- Approximation: Inapplicable. The search is exhaustive over the graph.

The public suite compares the route with the scoped request and the one-shot join. That comparison, the wide search and the equal-cost order passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Several routes of one instant share its graph, and the answer ends with the instant. `src/internal/environment-runtime/environmentLinks.test.ts#counts all inspected entries for independent route pairs` counts the entries.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IPreparedJoinedEnvironmentLinks.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`at` judges every link between spaces at one instant over portals prepared once and returns the joined graph. `joinEnvironmentLinks` answers the declared links of every layout through it. The limits of reach, control and body come from the link and the traveller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The horizontal gap is measured only for a body that states a limit, and no connected groups are built.
- Shape construction: Inapplicable. The links are judged by their ports.
- Spatial queries: Inapplicable. Each link names its ports.
- Coupling: Applied. The links are independent within an instant.
- Numerical decisions: Applied. Every limit is inclusive and has no tolerance, and `src/internal/environment-runtime/internalLinkRefusals.ts` compares only an overflowed span with infinity. `src/internal/environment-runtime/prepareJoinedEnvironmentLinks.test.ts#keeps a sub-ulp gap excess and a suspended seam in joined refusals` states an excess below one unit of rounding.
- Approximation: Inapplicable. Nothing is sampled.

The focused case passed for both the gap excess and the suspended seam.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Every instant reads the portals and links of the preparation. `src/internal/environment-runtime/environmentLinks.test.ts#prepares qualified adjacency once and keeps callback and traversal work constant across N and 2N disconnected links (#8813)` counts them. An instant keeps nothing for the next.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IPreparedJoinedEnvironmentLinks.routeAt

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`routeAt` answers one route at one instant and judges only the links that can connect its ends, unless the request asks for every refusal. `prepareCrossingRoute.ts` asks it for the instants of a crossing. It shares the judgment of `at`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The public suite expects two port reads and one control read while an unconnected link stays unread.
- Shape construction: Inapplicable. The answer names connectors.
- Spatial queries: Applied. Connected groups of spaces select the links, and the heap of `routeJoinedSpaces.ts` the next portal.
- Coupling: Applied. A link outside the group of both ends cannot change the route.
- Numerical decisions: Applied. The limits are those of `at`, and the public suite states a closed gate as a refused control.
- Approximation: Inapplicable. The search is exhaustive within the group.

The public suite compares the connectors with those of `at`. The public case passed, including the callback counts and closed gate.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The groups are built once at the first scoped request and belong to the preparation, since links without regard to their state decide them. The case with N and 2N unconnected links in `environmentLinks.test.ts` bounds the later work.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareJoinedEnvironmentLinks

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareJoinedEnvironmentLinks.ts` qualifies the portals and inner links of separate spaces once for many instants. `prepareCrossingRoute.ts` keeps the handle of a crossing and `joinEnvironmentLinks.ts` uses one for a single instant. A quay, a lift stop and a coupled wagon are the same to it, namely two spaces and a link between their ports.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Preparation judges no link between spaces and builds no groups.
- Shape construction: Inapplicable. The graphs are given.
- Spatial queries: Applied. Adjacency by portal replaces a scan of all links.
- Coupling: Applied. What stays fixed is separate from the ports and controls of an instant.
- Numerical decisions: Applied. Inner sections are judged by the body once. `src/internal/environment-runtime/prepareJoinedEnvironmentLinks.test.ts#checks internal sections behind wide portals and routes around a blocked aisle` states them.
- Approximation: Inapplicable. Nothing is sampled.

The blocked aisle and the disconnected link cases passed, including the callback and traversal counts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The handle owns its tables, and a changed graph needs a new one. Two handles share nothing, so a restored graph gives its first answers again. `src/internal/environment-runtime/prepareJoinedEnvironmentLinks.test.ts#counts independent route pairs beyond 64, reversed, repeated and joined` counts the work of 65 and 130 pairs over one handle.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.joinEnvironmentLinks

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/joinEnvironmentLinks.ts` joins the graphs of separate spaces for one instant. `environmentLayout.ts` uses it for the links that a layout declares, whose frames are at rest. It prepares the shared handle and asks it once, so it has no rule of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. One instant is judged and no groups are built.
- Shape construction: Inapplicable. The graphs are given.
- Spatial queries: Applied. The route search is the prepared one.
- Coupling: Applied. One instant needs no separation of fixed and moving parts beyond that of the handle.
- Numerical decisions: Applied. The limits are those of the prepared handle.
- Approximation: Inapplicable. Nothing is sampled.

The public suite compares its connectors with those of the prepared handle. The public case passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A layout has one instant, which repays no stored handle. Callers with several prepare one. The function keeps no state.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.resolveSpaceStations

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/resolveSpaceStations.ts` places the sites of a declared station by its anchor and focus and names the solids inside its clear area. `environmentLayout.ts` calls it for the stations of a place and `resolvePartSpace.ts` for those of a space of parts. It moves nothing, and a desk, a stove and a stage mark differ only in their data.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A station without a clear area tests no solid, and without solids no index is built.
- Shape construction: Inapplicable. The clear area is a box in the frame of the station.
- Spatial queries: Applied. An index over the solids selects the candidates, and fifteen separating axes decide between the turned box and the world box of a solid.
- Coupling: Applied. The stations are independent.
- Numerical decisions: Applied. The turn comes from half angles without trigonometry. The weld distance of the two boxes decides contact, where a fixed 1e-12 m let a touching solid far from the origin overlap by rounding.
- Approximation: Applied. A solid enters by its world box. The box encloses the solid, so an intruder is never missed, while a turned solid can be named beside the area that it leaves free.

`src/internal/environment-runtime/environmentPublicRemediation.test.ts#uses closed-form yaw and SAT OBB-vs-AABB clear areas in resolveSpaceStations()` states four directions within 1e-12 and a free solid in the empty corner of the turned box. The values agree with the source as read. It also states that a focus straight above and one on a missing anchor keep the rotation of the anchor. The focused case passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call builds at most one index for all its stations and keeps nothing. The solids of a layout are complete only when its stations are resolved, so no earlier index can serve, and a changed solid is read at the next call.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.reconcileTerrainBorders

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/reconcileTerrainBorders.ts` joins the ground of neighbouring parcels along a declared border and continues paths, streams and water of the same name. `environmentLayout.ts` calls it for every place with borders, and `src/internal/environment-runtime/applyTerrainBorders.ts` applies the new ground to supports, solids and drawings. The rule reads edges, height rules and names of any two parcels. A difference in height and one in slope on the same border are both told.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A parcel without a border is never prepared, which `src/internal/environment-runtime/environmentPublicRemediation.test.ts#emits real blended border rules and actual crossing coordinates in reconcileTerrainBorders()` states.
- Shape construction: Applied. A blend adds one shaped line and drops the level samples between its knots.
- Spatial queries: Applied. Only the shared edge is read, never the inside of a parcel, and names select the features.
- Coupling: Applied. Every border is sampled before any rule changes and measured after all have. `src/internal/environment-runtime/terrainBorder.test.ts#reconciles conflicting corners across all connected blends in declaration order` states a shared corner. A height that a corner takes from another border fades out over the blend width, so the rest of the border keeps its mean. The case states the middle of that fade and the border beyond it.
- Numerical decisions: Applied. Edges, heights and water levels have to agree within the weld distance of both parcels, because `src/internal/environment-runtime/walkableGroups.ts` joins floors under no wider one. A fold counts above the greatest rotation and a width above the greatest relative size of `VISUAL_APPROXIMATION_POLICY`. `src/internal/environment-runtime/prepareBorderGround.ts` reads the climb on the asked side of a crease from the ground itself.
- Approximation: Applied. `src/internal/environment-runtime/terrainBorderStations.ts` finds every stated feature on the edge. `src/internal/environment-runtime/refineBorderStations.ts` halves a stretch until the certificate that also divides the drawn mesh, `src/internal/graded-ground/boundGroundTriangle.ts`, keeps each graded ground within its tolerance of the line. A blended stretch also has to stay within half the hidden fold over the blend. A difference that no place reads is therefore no greater than what the two drawings leave. A height grid is a parabola within a cell, which its ends and middle fix. `src/internal/environment-runtime/sampleSeamAgreement.ts` divides the seam of two walkable floors by the same bound.

The conflicting corner case and the public blended border case passed. No case has a bump between two noise grounds that is narrower than the even steps used before, or stands at a limit of fold or width.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One reader serves each height rule for the stations, the inspection and anchored water, and an unchanged rule needs no second. The heights of a border are kept while it is divided, and one probe gives height and climb together. `walkableGroups.ts` prepares one reader for each rule however many patches lie on it, and compares no two patches of one ground. A call keeps nothing, so an edited and restored parcel gives its first answer again.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.evaluateWallRelease

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/evaluateWallRelease.ts` cuts the releasable pieces of one wall and answers its state before and after each release. `src/internal/environment-runtime/environmentBuilding.ts` cuts the wall of every compiled building that declares releases with it. `packages/film/src/internal/reader/prepareWallReleases.ts` asks it for the state of the compiled pieces at an instant. The picture and the obstacles of a shot take a released piece out through the pose of the place and do not evaluate the wall again. How a piece falls belongs to Physics.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The other walls are not read, and a piece without a density has no mass.
- Shape construction: Applied. A cut takes the thickness of the wall from the remaining volume, whatever thickness the piece states. A rectangular piece is a box. Any other consists of the convex prisms of `src/internal/model-form/extrudedForms.ts`, which also build the compiled wall, so the notch of a concave piece stays free.
- Spatial queries: Applied. The rectangles of two outlines reject before the planar combination.
- Coupling: Applied. A piece is judged against the wall, its openings and the pieces accepted before it, and all its independent faults are told.
- Numerical decisions: Applied. An outline that crosses itself is refused as unusable before its relation to the wall is asked. A remainder counts once its area exceeds the weld distance of the wall along its rim, and an outline below that area is refused wherever it lies.
- Approximation: Inapplicable. The outlines are polygons.

`src/internal/environment-runtime/environmentPublicRemediation.test.ts#rotates wall release frames/bounds, rejects overlaps, and reuses static shapes in evaluateWallRelease()` states an overlap, a piece outside, the turned bounds within 1e-9 m and the areas before and after a release. That case and `src/internal/environment-runtime/environmentPublicRemediation.test.ts#cuts the full wall thickness while leaving a released panel's notch free` passed. A 3 m² cut through 0.5 m of wall leaves 6.5 m³. The 0.25 m panel weighs 30 kg and its notch stays free. A crossed outline, zero thickness and negative density yield three ordered findings. `src/internal/environment-runtime/environmentPublicRemediation.test.ts#admits a release only above the rounding area of the wall` passed at 4e-12 m² and its two adjacent binary64 values. Only the larger area was accepted.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The convex parts of a piece are built at the first instant that needs them, and later instants read the same objects, which the case above states for two instants. The compiled building reads no instant and builds none. It evaluates each wall once. Film's reader takes the accepted pieces from the compiled building and evaluates each wall once for all its instants, since compiled data hold no state in time. Two evaluations share nothing. `packages/film/src/internal/reader/filmPlacesConsumers.test.ts` passed both `prepareWallReleases evaluates timed wall handoff and refuses opening crossings without compiling sibling walls (#8818)` and `replaces a released piece exactly at its event`.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareOccurrenceIndex

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/prepareOccurrenceIndex.ts` indexes the bounds of placed things and selects those that the volumes of several passes touch. `packages/film/src/internal/staged/prepareStages.ts`, `packages/film/src/internal/reader/prepareShot.ts` and `packages/film/src/internal/reader/selectShotOccurrences.ts` prepare it. The index knows boxes and the order of the placements. Cameras, lights and passes stay with Film.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A pass without a volume selects every thing without a search. `src/internal/environment-runtime/environmentPublicRemediation.test.ts#short-circuits panoramic null passes in prepareOccurrenceIndex()` counts no candidate read for 16 placements.
- Shape construction: Inapplicable. The bounds are given.
- Spatial queries: Applied. The index returns the candidates of a volume, and a thing without bounds is always selected.
- Coupling: Applied. Several passes select each thing once, in the same order whichever pass comes first.
- Numerical decisions: Applied. Closed bounds are compared as they are given, so a volume that touches a thing selects it.
- Approximation: Applied. A box can enclose a thing that the camera misses, so the selection is an upper bound and never loses a visible thing.

The panoramic case passed in both pass orders with no candidate reads.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One preparation builds one index for all its queries. `prepareStages.ts` keeps it with a stage, and the two other readers prepare their own only for placements that come without a stage. An edited stage has new placements and a new index, and the index of the first serves again after undo while Film keeps that stage.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareWaterQuery

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/prepareWaterQuery.ts` binds compiled bodies of water to regions and answers their surface, wet line, medium and depth along a route. `installEnvironment.ts` reads depths for link routes from it, and `packages/film/src/internal/lighting/prepareEnvironmentMedia.ts` the medium of a camera. A declared water ID wins against the path of another water in either order, also for a level override. A stream, a pool and a sea differ only in their data.

How stated waves run belongs to Physics. The caller supplies that law as `prepareWaves`, and `src/internal/environment-runtime/prepareWaterWaves.ts` only places its surface in the horizontal axes of the water. Without a law, or where the law refuses, the water stands at its rest level, its depth along a path is unresolved and a fault names its waves.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Waves are prepared at the first read of the level of their water. The list of waves is asked at most once for each water, for a depth along a path or when adding the level rounds a height. The check of open portals needs the two rest levels alone.
- Shape construction: Inapplicable. `src/internal/environment-runtime/waterRouteCuts.ts` clips a route against the given region or outline and builds no surface.
- Spatial queries: Applied. `collisionIndex` selects bounded waters, while unbounded ones and tilted outlines stay candidates in declaration order. `src/internal/environment-runtime/prepareWaterQuery.test.ts#prunes disjoint pools before level reads and preserves prepared declaration order` states one candidate at 16 and 32 pools.
- Coupling: Applied. `surfaceAt` checks the plan before the level, except where the level moves the local point.
- Numerical decisions: Applied. Bed depth and level are summed as fractions before rounding. `surfaceAt` and `mediumAt` throw a `RangeError` where the law cannot resolve the phase of a distant or late place, and where the exact rounding error of adding the level exceeds the error that the law states. A distant height or a small wave on a high level could be read as a false number before.
- Approximation: Applied. The depth of one plain wave is solved with exact fractions and an enclosed cosine. That of several is bounded on divided spans, and the interval includes the rounding of every phase and term, so a late or distant route has an interval and no false number. `src/internal/environment-runtime/displacedWaterDepth.ts` encloses displaced waves by the slope and error of the law and the rounding of the level. An exhausted division leaves the interval open.

The bounds follow from the source as read. The water cases supply an analytic law, since how waves run belongs to Physics. In `src/internal/environment-runtime/prepareWaterQuery.test.ts`, `checks the complete wet interval for a wading route` encloses the depth of two plain waves, also at a second so late that no phase is known, `refuses points where the level of the water rounds its waves away` reads a small wave near zero and refuses it on a high level, and `tells every way the findings of its own waves and leaves refused waves at rest` states refused, limited and missing laws. These cases passed in the focused run.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each wave statement is prepared once at its first read, also where repeated members share it, and `wavesPreparedCount` counts the preparations so far. `src/internal/environment-runtime/prepareWaterQuery.test.ts#asks the law once for repeated members and never for water that nobody reads` states both. The second that was read last stays bound for each water. `src/internal/environment-runtime/prepareWaterRegions.ts` resolves the rooms once for the query and the check of open portals, so R rooms encode at most R paths. The installed place prepares one query for its state, and the layout compares rest levels without waves or an index. A query owns all of it, so another level or its undo cannot read old waves.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareEnvironmentAir

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/prepareEnvironmentAir.ts` answers which air and which falling rain a point or a line of sight meets. Air ends at the walls of its region and spills through open portals within a stated reach. `prepareEnvironmentMedia.ts` of Film uses it for the view of a camera. Haze, smoke and rain are the declared data of a region, and light transport stays outside.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A point in a region with its own air reads no spill.
- Shape construction: Inapplicable. The regions are given.
- Spatial queries: Applied. One index over the regions and one over the spills select the candidates and reach as far as the exact tests. `src/internal/environment-runtime/environmentAir.test.ts#splits one line of sight into its media` states a line and one visited region beside 20 and 40 distant ones.
- Coupling: Applied. The innermost region wins and then the earliest declaration, for a point and a line by one function. `src/internal/environment-runtime/environmentAir.test.ts#answers a clear room inside haze` states a nested room.
- Numerical decisions: Applied. A cover counts when its span above the point is positive. `src/internal/environment-runtime/environmentPublicRemediation.test.ts#handles micro rays, >1e6 overhead cover, and order-independent non-transitive overlaps in prepareEnvironmentAir()` states a ray of 2^-31 m within 1e-12, a point above 1e6 m and three orders of overlapping regions.
- Approximation: Applied. Extinction that varies with height has a closed exponential integral, with its series where the exponent is below 1e-5 and the closed form would cancel. `src/internal/environment-runtime/environmentAir.test.ts#integrates extinction with height` states it.

The micro ray and overhead cover case passed. `src/internal/environment-runtime/environmentPublicRemediation.test.ts#selects the first room on a shared wall in both room readers and air` checked that `mediumAt` and `mediaFor` give the same medium and space across a common wall and on the wall itself in either declaration order.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One preparation builds at most two indexes and resolves the inherited air of each region once. Every point and line reads them. Nothing is shared between preparations, so an edited region and its undo each give the answers of a fresh one.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareHollowedMatter

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/prepareHollowedMatter.ts` hollows ground or solid matter by named regions and publishes floors, faces, mouths and thin places. `src/internal/environment-runtime/lowerHostOpenings.ts` calls it for every parcel and mass that holds a region and for a sweep that stands alone. A cave, a cellar and a duct are the same regions to it. The declaration of the host stays as it is.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Distances between hollows are measured when the table is first read. `src/internal/environment-runtime/prepareHollowedMatter.test.ts#limits gallery seam candidates and defers pair measurements until requested` counts them. A required minimum can refuse a pair, so the preparation then measures each pair that the boxes of the triangles do not prove thick enough, and tells the thin ones in declared order. `src/internal/environment-runtime/prepareHollowedMatter.test.ts#measures before the table is read only the pairs that a minimum could refuse` counts no pair, the neighbours alone and every pair for 8 and 16 galleries.
- Shape construction: Applied. Floor queries and distances read the few flat triangles of a face, and only drawings carry the relief. Only the named slab is clipped, which `src/internal/environment-runtime/prepareHollowedMatter.test.ts#clips the named slab and leaves its sibling intact` states.
- Spatial queries: Applied. An index over the triangles of a floor bounds one probe. `src/internal/environment-runtime/environmentPublicRemediation.test.ts#measures skew edge-edge separation, prunes floor triangles, and reports roughness cap in prepareHollowedMatter()` expects at most eight triangles for floors of 20 and 40 m. Two hollows skip every pair of triangles whose boxes lie beyond the nearest distance so far. The boxes hold the triangles themselves, so a declared box that misses them hides nothing, which `src/internal/environment-runtime/prepareHollowedMatter.test.ts#proves a minimum by the faces and not by the declared box` states.
- Coupling: Applied. The relief is pinned at the rim of a face, so neighbouring faces meet.
- Numerical decisions: Applied. A triangle counts as upright by the sine between two directions of its plan, at any size, and the height at a point is read from the same directions. Two triangles are compared through the shared nearest points of a corner and a triangle and of two edges, which rescale their lengths by a power of two before they multiply them. A triangle without area is read as its nearest edge. An edge too short to be represented beside the other lengths, or a distance beyond the range, is refused with an error. The middle of a mouth without a radius and the reach of a region beyond its host are judged within the weld distance of their coordinates. The skew case states two crossing edges within 1e-9 m of 1 m. In `src/internal/environment-runtime/prepareHollowedMatter.test.ts`, `measures one separation at every size of its triangles` states exact distances and middles at sizes of 1, 2^300 and 2^-300 m for a corner over a face, skew edges, parallel faces, a crossing and triangles without area. `refuses a separation whose lengths cannot be represented together` states both errors, and `reads a floor at every size and refuses an upright one` the heights and both sides of the upright limit at the same sizes. A pair counts as thick enough only where the gap between the boxes, less the weld distance of the largest coordinate, reaches the minimum, and where no length of the pair can be refused. Every other pair is measured and compared with the minimum itself. `judges a minimum at the measured thickness and beside it` states both neighbours of the limit, `measures at once where the boxes of two regions cannot prove the minimum` skew edges, a room inside another and a shaft in a pillar, `measures regions without a face by their boxes under a minimum` the regions without a triangle, and `refuses an unrepresentable pair before it returns under a minimum` both errors.
- Approximation: Applied. A declaration states an amplitude and a wavelength. The relief has four divisions for each cycle and a corner at one peak of each sign where the face holds one. It is linear between points of the wave, so it never leaves the amplitude. A wave too fine for the largest division is told. `src/internal/environment-runtime/prepareHollowedMatter.test.ts#keeps capped relief peaks inside a nonrectangular gallery` states the peaks.

The focused checks passed for separation at three scales, refusal at incompatible scales, floor height, seam and pair counts, and relief peaks in `src/internal/environment-runtime/prepareHollowedMatter.test.ts`. The skew case and the floor triangle count passed too. No case stands at the limit of a mouth or a host.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One preparation triangulates each face once and shares the flat triangles between the floor queries, the open rims and the distances. The distances use `src/internal/triangle-geometry/closestPointOnTriangle.ts` and `src/internal/segment-geometry/closestPreparedSegmentPoints.ts`, and the span of each edge is measured once for a pair of triangles. Each floor has at most one index for all its probes. A distance table is measured once and read again afterwards. Rows that a minimum needed first are taken over by the table, and the prepared triangles go once it is complete. Nothing is kept for the next preparation, so a restored region gives its first answers again.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.resolveCoupling

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/resolveEnvironmentCoupling.ts` lowers a declared window into four numeric rows and returns every other coupling as it is. `src/internal/environment-runtime/environmentCarrier.ts`, `environmentLayout.ts` and `packages/kinematics/src/internal/staging-reading/bindCouplings.ts` read the rows, so an interlock is the same at rest and in motion. The operation moves no joint.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A coupling without a window returns the same object.
- Shape construction: Inapplicable. The answer is a table.
- Spatial queries: Inapplicable. The terms are read in order.
- Coupling: Applied. Each term is judged alone, and all their faults are told.
- Numerical decisions: Applied. The scaled plateau must lie strictly between zero and the half width, so rows neither coincide nor lie at infinity.
- Approximation: Inapplicable. Four rows hold the declared window exactly.

`src/environment/AutoMovieGeometryEnvironment.test.ts#resolves authored coupling windows into numeric rows and rejects invalid or ambiguous windows` states the rows, the identity of other couplings and a plateau that rounds onto the half width. The focused case passed with the declared table and factor types.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each owner lowers a coupling once and passes the rows on. A resolved coupling passes through without a copy. The function keeps no state, so an edited window and its undo each give fresh rows.

- satisfied: true

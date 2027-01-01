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

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared function owns the child and member indexes of one space and keeps nothing outside itself, so an edited space needs a new reader and a restored one gives its first answers again. `src/internal/environment-runtime/prepareRepeatSelection.ts` prepares one member reader for each repeat and binds quantities only for a count or span that is not literal.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareReplacementPaths

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/part-model/prepareReplacementPaths.ts` turns authored repeat selections into literal occurrence paths for one space. Compiler reads it in `packages/compiler/src/internal/session/part-model/bindRidingSupports.ts`, `packages/compiler/src/internal/session/part-model/checkStagedEnvironmentLimits.ts` and `packages/compiler/src/internal/session/part-model/stagePartScene.ts`, and Film in `packages/film/src/internal/staged/prepareStagedScene.ts` and `packages/film/src/internal/staged/prepareReplacementLookup.ts`. A placement without a space or a selection keeps its path. Space admission owns the findings of a repeat, and each consumer reports a placement that it cannot match.

Compiler's `packages/compiler/src/internal/session/part-model/resolveStagedReplacements.ts` passes the projected environment space through `prepareReplacementPaths.ts`. The public reader and both internal path operations accept the read-only projection, including keyed replacement spaces. They read names, keys, ordinals and copies without copying or modifying any mesh arrays.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Preparation expands nothing. N placements that address R repeated declarations expand each of the R once, where N separate readers expand N times.
- Shape construction: Inapplicable. The path selects an occurrence that the space resolver has assembled.
- Spatial queries: Applied to names. The scan of a sibling list resumes at the next unread name, so all lookups in a list of S names read at most S, where a scan for each of N placements reads up to NS. A list with one entry is compared directly.
- Coupling: Applied. Each selection decides the next space through its keyed override or default child, and a copied placement consumes the last one.
- Numerical decisions: Applied. An ordinal addresses the surviving keys of `expandPartSpaceRepeat`. A generated repeat stays compact and derives the requested key alone, so a repeat of 2³² − 1 members allocates none of the others.
- Approximation: Inapplicable. Paths match exactly or not at all.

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

A terminal copy key is appended only while one ordinal and one place name remain, so a path that already names its copy keeps its suffix.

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

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Only the arrays and objects on the way to the selected layout are copied, and Geometry keeps nothing. Siblings keep their identity, and the original declaration is not written, so an undo reads it as it was. Film owns the layouts of one production in `prepareStages.ts` and asks again only for changed choices.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.install

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/installEnvironment.ts` registers source discovery, element lowering, layout and the queries of a place in the caller's registry. Compiler installs it once in `packages/compiler/src/internal/session/productionServices.ts` and publishes its queries to productions, stagings and Film. Selection precedes model discovery, and `selectFurnishing` follows dependencies after overrides. `src/internal/environment-runtime/ENVIRONMENT_KINDS.ts` and `src/internal/environment-runtime/environmentObject.ts` overlay the choices of a copy through one `src/internal/part-model/copyUseOf.ts`.

The kinds of content are data of the registry, so a caller adds its own without a branch here. Geometry owns no wave law. Compiler passes the law of Physics through `packages/compiler/src/internal/session/prepareEnvironmentWaves.ts`, and a link route tells what the waves of the waters on its way told. Names that a declaration states select only its own entries. `installEnvironment.ts`, `src/internal/environment-runtime/prepareRoomFaces.ts` and `src/internal/environment-runtime/placedJoints.ts` look up the finish of a moving part, the finish and substance of a wall face and the rest of a joint that way. A part named `constructor` or `__proto__` could select an inherited member before.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Appearance is separate from element lowering. `src/internal/environment-runtime/stripVisualFinish.ts` takes the visual finish out of the key of an entry, and `serializeModelResource` names a placed model by the key of its structure. A new finish or look of a model then lowers no element whose rows can show it. The layout reads the scene, solids and joints of a model and asks for no mass.
- Shape construction: Applied. `prepareGroundShapes` leaves out height graphs under vertical decks, `bindOpeningSizes` cuts the wall without resizing the placed filling, and `layPassage.ts` measures the clear ends once for each installed opening. An opening driven by a ball joint is measured at the coordinates of its posture row, where names of the product axes read it at rest. `src/internal/environment-runtime/sweepRings.ts` lays a swept section with the mitred corners of `src/internal/sweep-form/mitreRings.ts`, so both stretches at a corner keep the whole section, and the walls and the cut into a host share these rings. Projection carried the section before. It turned upside down beyond a right angle and changed its area at every uneven corner. A corner too sharp for its section is told at its station.
- Spatial queries: Applied. `collisionIndex` serves solids, ground, rooms, links and water. Each index encloses its members with outward bounds and keeps declaration order. `src/internal/environment-runtime/slabReleases.ts` combines the areas of a liftable piece and a room face or another cut only where their outlines meet, and a piece inside a face without holes needs no area at all. It combined every pair before. `src/internal/environment-runtime/prepareRegionOverlap.ts` gives no volume once a nearly vertical facet rises beyond binary64.
- Coupling: Applied. The static layout precedes the pose, its routes, sights and media. Furnishing that needs an interior, a threshold or a prop takes part in one joint layout. A closed connector enters neither search of `planLinkRoute`. A passage waits for the entries at its ends and stops. `src/internal/environment-runtime/circularEntries.ts` names the entries that wait for each other and passes over an end that is null or absent, where it threw before and the whole place was lost. Both the element path and `src/internal/environment-runtime/environmentLayout.ts` read the ends through `src/internal/environment-runtime/passageEnds.ts`. It tells each missing or unknown end at `content.from` or `content.to`, also when both fail, and leaves out that passage alone. The search for fitted openings in `installEnvironment.ts` skips such an end, so the routes of the other passages remain.
- Numerical decisions: Applied. Ranges are compared as they are stated, and only overflowed arithmetic is compared with infinity. Contact is decided by the weld distance of the coordinates that take part, in `src/internal/environment-runtime/joinRegionFaces.ts`, `src/internal/environment-runtime/lowerHostOpenings.ts`, `src/internal/environment-runtime/terrainPatches.ts` and the filling of an opening. Fixed lengths decided it at every scale before. `src/internal/environment-runtime/subtractHostCells.ts` cuts upright boxes by their exact intervals and every other solid by the planes of the cutter. Each corner is asked once for its side of a plane. The sign is exact and its size measures nothing, so `src/internal/surface-tree/prepareCrossingShare.ts` gives the place on an edge, rounded once. The plane of a face comes from the widest triangle of its fan, since the first three corners can lie almost on one line and lean the plane.
- Approximation: Applied. `src/internal/environment-runtime/carrierBends.ts` divides a course until the bound of its second derivative times the squared interval over eight meets the drawing limit of 0.001 m. The bound includes the twist about the heading that a course outside one plane adds. An exhausted division is told as unresolved.

A swept path is straight between its stations, so one ring at each station holds the walls exactly. Where the inner mitres of a return coincide, `src/internal/environment-runtime/buildEnclosedRegion.ts` keeps the two triangular walls and drops the wall that has vanished.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`RetainedSnapshot` holds the state of one installation, and Compiler decides how long it lives. Solids, drawings, the link graph and the water query are prepared at their first request and belong to the state that they read. The published models of a space are read lazily, and a finding that several entries share is told once. E fitted ends on D installations prepare at most D section readers.

`src/internal/environment-runtime/environmentLayout.ts` prepares the bounds reader of each source solid once in one layout, so copies of a model share it. For a local definition it also keeps these readers by the geometry that it publishes, as `shapeBounds` of `src/internal/environment-runtime/IEnvironmentState.ts`. `projectStateToWorld` in `src/internal/environment-runtime/environmentElementResults.ts` reads that table for each other frame of the definition and leaves it unchanged. It measures a solid that the table lacks directly, and builds ground shapes again from their patches.

The query `environment.solids` in `installEnvironment.ts` hands the tree of the solids of one version to the next version of the same environment. At its first question, `src/internal/environment-runtime/collisionIndex.ts` compares the bounds of the new rows with those that the tree was built from. Equal lengths require one pass by ordinal. Otherwise the common prefix and suffix delimit the replaced run. If each of the removed and added sets fits one leaf of 12 and contains fewer than half the current rows, the query discards removed hits, shifts suffix ordinals and merges direct hits in declaration order. Every other version of more than 12 rows builds its own tree, and a version of 12 or fewer needs none. Each version is compared with the tree itself, so edits form no chain, and the tree of an earlier reader is never written. Rows that have equal bounds can be distinct objects. The answer uses current shapes even for unchanged bounds. Before, only poses shared a tree, by the identity of their rows, and every edit of a declaration built a new one.

Portals and links belong to one version. Its adjacency is bound at the first route and reads nothing of the version before, so a bridge that was removed or moved cannot remain in it.

`src/internal/environment-runtime/environmentCarrier.ts#readDoors` uses the resting and declared open extents to place the landing wall. The sampled pose determines the leaf and its free passage, so the wall stays where it is as a leaf swings.

An edit changes the key of the elements that it reaches, so the others are read again and not lowered. Two installations share nothing.

A placed model has two keys. `src/internal/model-runtime/modelStructureKey.ts` digests its record without materials, images, part materials and drawing groups, and `src/internal/model-runtime/modelKey.ts` adds those to the same digest. An entry, a child and a joined layout each keep the structure in their own key and the ordered looks of their models beside it. When the looks alone differ, `src/internal/environment-runtime/prepareLookBinding.ts` pairs the former models with the present ones and replaces them in the placements, drawings, props and prototypes. Frames, solids, anchors, mechanisms and routes keep their objects, and the collision key is kept with them. The layout key is digested again, since it names the complete keys. An undo has the former keys and takes the same path back. A row that shows a changed form of its model, such as a cut one, has no pair, and its owner is lowered. The socket of a practical light names a material and a sampled pose makes a scene of its own. The complete key therefore stands in the structure of an entry or child with either, and a socket of the joined layout enters the key of its emitters.

`repaintEntries` paints the generated rows of a child by the entry that owns them. It serves a child that is retained alone and one within a joined layout. An unreadable color stays in the structural key, so the layout tells of it as a fresh one does. A child with nested layouts, ways or host cuts is lowered again after a change of finish.

`publishEnvironmentLayout.ts` produces the same ordered digest for the combined and incremental paths. Watched entries and namespaced children leave publication to the parent. An independent repaint reuses the layout when the declaration and fixture orders, scope, rule identity and projected layouts agree and both readings are free of findings. Reparenting updates the dependency even at an equal frame.

[environmentElementResults](../../src/internal/environment-runtime/environmentElementResults.ts) binds root rules from the placed models, including their sampled state. An edit of the rules alone leaves all n eligible entry lowerings intact. [applyLayoutCouplings](../../src/internal/environment-runtime/applyLayoutCouplings.ts) uses the same declaration resolver in both paths. [environmentCouplings](../../src/internal/environment-runtime/environmentCouplings.ts) admits k valid rules with distinct names and available leaders in one mechanism preparation. With no prior laws, k separate preparations would visit 1 + … + k laws. No later unique declaration can change the axes of a known joint, fix a malformed table or remove a cycle in an earlier prefix. Ambiguous bindings and failed preparations take the ordered path, which can still need k preparations.

For a joined layout, `selectJoinedProducts` separates the physical inputs from generated visual finishes, root rules, emitter data and light sets. `joinProducts` binds only the affected root products and puts their findings between the entry and host findings. Carriers precede root laws, and child rows follow them. The parent sees the anchors present before child and border adjustments. A changed emitter invalidates its sets. A paint edit alone replaces generated drawing materials and default terrain finishes without rebuilding solids, anchors, mechanisms, routes, the overlap index or either public key. Building materials with their own finish stay unchanged. Physical material, unknown finish fields, frames, openings and cut inputs remain in the physical key. Live providers have no such key. `installEnvironment` evaluates declared sights against the selected layout independently.

During a physical edit, `environmentLayout.place` keeps the local extent and shape readers for each matching model structure, posed state, fixed parts and solid order. The entries that the root lays out in place and every child that is laid out with it share these tables under qualified ids. For n copies of a model with s solids at distinct paths, moving one copy projects s solids instead of ns when the other frames and anchoring agree. World rows use the qualified path and exact frame including signed zero. Host cuts operate on those rows anew. Only the latest definitions and occurrences survive in the next result. The ordered collision identity controls reuse of the world key. Changed public rows still require the layout digest.

`prepareEnvironmentScene.ts` indexes the earliest opening of each walkable surface by space and surface. The retained place in `installEnvironment.ts` keeps one static list for the half-open interval containing the requested time. A seek outside it reselects from the original rows. Each query removes the moved entries and appends their current shapes in move order, testing their own ground times. A changed scene still requires a route request.

The water query of a place keeps what the waves of each water told and repeats it to every depth that is read there, so the findings of a route do not depend on earlier routes. `linkRoute` collects them by identity: a finding is told once for its water, however many links cross it, and equal reasons of two waters stay apart by their segments.

`src/internal/environment-runtime/buildEnclosedRegion.ts` places each of P rings with S corners once. `enclosedRegionKind.ts` registers the cut on the layout builder. `applyHollowedHostCutouts.ts` asks for it only for a mass host. `sweepCells.ts` maps source indices from triangulation back to the wall corners and partitions them once for all hosts. This saves P ring builds and PS placements per host.

A link, an opening, a border, a furnished room or a part joins the entries of the root in one layout. `src/internal/environment-runtime/selectSeparateEntries.ts` names the entries that no such relation reaches into. Its answer depends on the present input alone, so a fresh layout and an edited one choose the same entries. `environmentLayout.ts` asks for each of them through `IApart`, and `layPlaced` and `layConnected` in `environmentElementResults.ts` answer with the element that a layout without relations retains too. Both routes therefore pass one table of elements on. The first link beside n buildings and the loss of the last one lower none of them. Where another owner holds a name of such an entry, it is laid out in place.

Every other entry of a joined root has a record, and so has every entry of a child that is laid out with it, as `src/internal/environment-runtime/IEntryRecord.ts` describes it. In the root these are the furnished rooms, props, practical lights, carriers, enclosures, joined or cut terrains, buildings with installed leaves, entries that wait for each other and the kinds of a caller. The key of a record is the declaration of the entry without its visual finish, the structure of its models, its poses and the frame of the whole. The finish and the models stand beside the key. The record holds what the entry gave before and after every entry had its place, and each answer that it took from outside itself. These are the anchors of other entries with their fixtures, the shared landings, rooms and footprints, the ground cuts and the rooms that its kind chose. `environmentLayout.ts` takes a record up again where the key and all these answers agree, and lowers the entry otherwise. After a move of one of n buildings, that building and the entries whose answers changed are lowered. Host openings, props, links, borders, water levels, rules and lights are joined over the whole each time, and parts and ways are placed again.

`src/internal/environment-runtime/prepareEntryRecorder.ts` appends recorded rows in declaration order. `src/internal/environment-runtime/clipHostSupports.ts` replaces a layer that a host cuts and leaves the recorded one as it was. Findings are told in the order in which entries wait for each other, so a recalled entry tells its own at the same place as a lowered one. An entry whose anchor was refused, whose anchor or space has a duplicate, or whose name begins the path of a child or way leaves no record and is lowered each time. Each result owns its records and takes them from the one before it alone. After an undo the edited entry is therefore lowered again and the others are not.

A repaint without assembly leaves the elements and records as they were, and the next structural edit brings them up to the present look. `updateAppearanceOnly` and `rebindLooks` do so for an element. `src/internal/environment-runtime/repaintEntryRecord.ts` paints the drawings of a record that its entry generated, puts the present models into its rows and keeps every solid, anchor and answer. An entry is lowered instead where a row shows a changed form of its model. An entry that a relation begins or ceases to reach into changes its form and is lowered once, and the others are not.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.evaluateSights

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/environmentSight.ts` answers which share of a target a place sees through its openings, for any regions and obstacles that the caller resolves. The installed environment reaches the same function for the sights that a declaration demands through `src/internal/environment-runtime/evaluateDeclaredSights.ts`, and `packages/film/src/internal/staged/prepareStages.ts` asks it for each stage. The limits of a demand come from its declaration.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Without demands no region is resolved.
- Shape construction: Inapplicable. The query reads the portals and obstacles it is given.
- Spatial queries: Applied. Cones between a place and its target reject obstacles before any ray, and more than one demand shares an index.
- Coupling: Applied. The demands are independent and share only prepared obstacles.
- Numerical decisions: Applied. A cell of the target counts as clear only when one cone holds all its corners and every candidate obstacle is separated from it. It counts as blocked only when every cone is separated or one convex obstacle stops the rays to all four corners. Any other cell stays open. A box and a ball stop a ray by one rule. Where the eye touches or lies in the solid, the middle of the ray's chord through it decides, so matter hides what lies behind it and a ray along a face stays free.
- Approximation: Applied. A grid of rays estimates the share, and the open cells separate its lower from its upper bound. A demand between the two bounds stays undecided.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call prepares each obstacle at most once and shares it between all demands. The index is built only for more than one demand, since one reads each obstacle once in any case. Nothing survives the call. `prepareStages.ts` keeps the answer of a stage and asks again only for another stage.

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

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One pass over the path answers one request and nothing survives it. Film asks once for each shot and backdrop, so a prepared path would serve one probe.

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

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call visits each distinct subtree once. A caller can pass the result of an earlier call as `previous`, whose table of pure scales is stated in the result, so no table is hidden. The traversal copies only what changes, and an unchanged subtree keeps its identity. `setOwnProperty` keeps an own entry named `__proto__`.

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

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call returns a fresh list and keeps nothing. Callers with many ordinals bind `prepareReplacementPaths` or `preparePlacementIterations`, which hold one compact expansion for each repeat.

The read-only repeat projection preserves the identity used by the prepared reader. `partSpaceRepeatCount` takes only the projected count and span.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareLoadedDeck

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/loadedDeckGround.ts` turns the world nodes of a loaded deck into walkable patches and collision shapes. The nodes can come from any solver, and Geometry imports none.

A staged route whose `onto` names a hanging deck asks for it. `packages/kinematics/src/internal/way-playing/heightsOfWay.ts` states the deck to `AutoMovieKinematicsPathLaying.lay`, and `packages/kinematics/src/internal/path-laying/settleDeck.ts` settles the cord with the load at each place through Physics. It passes the width and the settled places here, reads `ground` between them, and gives the ground geometries of `shapes` to the way as its heights. The operation receives neither the cord nor the load, so nodes from another source get the same answer.

How far the straight ground between two places misses the deck under a moving load is a question for the caller, which tells it as `undecided`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The solids and their digests are built at the first read of `shapes` or the first `route`. `settleDeck.ts` prepares each bay of its search once as a deck of two nodes and reads the solids of the final bays alone, so a bay that is divided builds none. A bay without a usable horizontal run is told and left out while the others stand. A run beyond binary64 counts as unusable.
- Shape construction: Applied. Each bay has four corners and one height field of two by two, which holds its plane exactly. The solids take the prepared patches and measure no bay again.
- Spatial queries: Applied. `src/internal/environment-runtime/environmentGround.ts` indexes the patches once, and `src/internal/route-plan/askRoute.ts` plans over the shapes.
- Coupling: Applied. The bays are independent.
- Numerical decisions: Applied. A field starts at the corner of its own bay, so a distant deck keeps its small heights, where the intercept of a plane at the world origin would cancel them.
- Approximation: Inapplicable. The surface of a bay is a plane.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One preparation builds the patches and the ground index, and every later request reads them. The first read of the solids keeps them for the later ones. Two preparations share nothing, so changed nodes need a new reader and restored nodes give the first answers again. `settleDeck.ts` prepares only the bays that a division has made and keeps the readers of the others.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.ILoadedDeckReader.ground

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`ground` reads the height of a prepared deck at a point through `environmentGround`, which also answers for every installed place, and gives nothing beside the deck. `packages/kinematics/src/internal/path-laying/settleDeck.ts` reads it in the middle between two settled places and compares the height with the rest of the cord there. A miss beyond the tolerance of the route divides the bay, and so does a missing height, which marks a bay that was left out. The query takes a point and a space, and knows no cord, load or route.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A probe plans no route and builds no patch, solid or digest.
- Shape construction: Inapplicable. The query reads prepared patches.
- Spatial queries: Applied. The index of the preparation selects the patch.
- Coupling: Inapplicable. One patch decides the height.
- Numerical decisions: Applied. The height is read in the axes of the bay.
- Approximation: Inapplicable. The field holds the plane of the bay exactly.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Every probe reads the index that `prepareLoadedDeck` built and stores nothing. `settleDeck.ts` probes the reader of each bay once, in the middle.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.ILoadedDeckReader.route

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`route` takes a body, a start, a goal and optional obstacles and returns a way over the prepared deck, or every finding that prevents one. The deck comes from places that any solver has settled, so a hanging bridge, a net and a gangway differ only in their nodes and bays. The search is a static query over binary64 ground and solids and runs no load or motion, so it belongs to Geometry. `askRoute.ts` answers it and also `environment.route` of an installed place, whose ground can be a floor, a stair or terrain. Obstacles of the request join the shapes of the deck. The planner reads heights, solids and the body, and has no rule for a deck.

`packages/kinematics/src/internal/path-laying/settleDeck.ts` settles a deck under its load and reads `ground` and `shapes` of the same reader, since a staged route states its own pieces.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Without obstacles the request passes the prepared shapes as they are. `askRoute.ts` tells a missing shape, contact and course together.
- Shape construction: Inapplicable. The planner reads prepared shapes.
- Spatial queries: Applied in `src/internal/route-plan/planRoute.ts`. The first direct goal precedes all later ties, and the remaining planar distance orders the queue without overestimating.
- Coupling: Applied in `src/internal/route-plan/prepareRouteBody.ts`. Centred contacts make the support of a round body independent of its heading, so a turn changes only its rotation.
- Numerical decisions: Applied in `src/internal/route-plan/prepareRouteGround.ts`. The strict interior of an axis-aligned rectangle needs no ray test. Holes, rims and skew outlines keep the general test.
- Approximation: Applied in `src/internal/route-plan/prepareRouteLegs.ts`. The final measurement keeps half the stated gap between its samples and refines the clearance between them.

`src/internal/world-surface-height/prepareSurfaceContainsPoint.ts` copies the coordinates of a boundary at preparation, so a probe reads no authored ring.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each request reads the shapes that the preparation builds once at their first read, and leaves them unchanged. A list with obstacles belongs to its request, so a removed obstacle leaves nothing behind.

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

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`src/internal/environment-runtime/prepareLinkRouteGraph.ts` indexes the portals at preparation and reads the links once, at the first trip. The frozen handle serves only the graph that it was made from, so an edited graph is read again and the restored one reads its first rows. The installation keeps one handle for each fitted state.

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

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Trials belong to one request, since sites, depths and openings belong to its instant. The graph is read again only without a handle for it.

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

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A trial keeps its resolved holds for the ranking of the same request. The next request asks again, so a moved site is never stale.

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

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The depth of a section and the trial of its link end with the request. The water reader belongs to the installed state.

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

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A direct call keeps nothing. Film measures each stated room once at the first event without a named room and keeps the enclosed ones. It prepared an index over all rooms for that answer before. Readers with many probes use `prepareRoomLocator`, which measures a room once.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IRoomLocator.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`at` names the room that holds a world point. An inner room wins over the room around it, and the earliest declaration wins a tie. `prepareSoundRooms.ts`, `packages/film/src/internal/sound-rooms/preparePlaceAcoustics.ts` and `packages/film/src/internal/sound-planning/prepareProductionSoundSampler.ts` place emitters and listeners with it, for stated and for compiled rooms.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A miss measures no room and a hit only the room it names.
- Shape construction: Inapplicable. The query builds no shape.
- Spatial queries: Applied. The index over the bounds of the rooms selects the candidates. The bounds reach out by the weld distance of their coordinates, so no room is lost whose faces hold the point.
- Coupling: Applied. Containment comes first and the order of nested rooms second.
- Numerical decisions: Applied. `src/internal/environment-runtime/regionAtPoint.ts` decides by the planes of the faces. `src/internal/environment-runtime/pointInBounds.ts` reaches out by the weld distance, where a fixed 1e-9 m could not be resolved at 1e7 m.
- Approximation: Inapplicable. No fit takes part.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Every probe of a locator reads one index, and the answer for a room is measured once. Changed rooms need a new locator, and an old one keeps the answers of its own rooms.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IRoomLocator.measure

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`measure` returns the volume, the surface, the faces and the open sides of a named room. `preparePlaceAcoustics.ts` derives the reverberation of every compiled room of a place from it. It publishes the answer of `measureRoomAcoustics.ts`, which `prepareSoundRooms.ts` reads for stated rooms, and adds no rule of sound.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A room is measured at its first request, and later requests read that answer.
- Shape construction: Inapplicable. The faces are returned as they are.
- Spatial queries: Inapplicable. The name selects the room.
- Coupling: Inapplicable. The rooms are independent.
- Numerical decisions: Applied. The sum is the one of `measureRoomFacesVolume`, so both answer alike for one room.
- Approximation: Inapplicable. The faces are flat.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The frozen answer belongs to its locator and ends with it.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareRoomLocator

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareRoomLocator.ts` prepares the bounds of rooms and one index for many probes. `prepareSoundRooms.ts` gives it the stated rooms of a mix, and `preparePlaceAcoustics.ts` and `prepareProductionSoundSampler.ts` the compiled rooms of a place. It refuses rooms that hold each other in a circle. Which rooms count for an event is Film's choice, made before the preparation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Preparation measures no volume.
- Shape construction: Inapplicable. The faces are given.
- Spatial queries: Applied. One index is built over the bounds of the rooms.
- Coupling: Applied. The preparation is separate from the probes.
- Numerical decisions: Applied. `src/internal/environment-runtime/boundRoomFaces.ts` takes extrema of the given corners, which are exact, and `src/internal/environment-runtime/roundedBounds.ts` widens them by their weld distance.
- Approximation: Inapplicable. No fit takes part.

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

- Requested properties: Applied. One probe builds no index and measures only the room that wins.
- Shape construction: Inapplicable. The query builds no shape.
- Spatial queries: Applied. The bounds of a room reject before its faces are read.
- Coupling: Applied. The order of nested rooms is the locator's.
- Numerical decisions: Applied. Bounds, containment and volume come from the helpers of the locator, so the two readers decide alike. `src/internal/environment-runtime/pointInBounds.ts` and the index of the locator widen the bounds by the same rounding of `roundedBounds.ts`.
- Approximation: Inapplicable. No fit takes part.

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

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function keeps no state. The compiled space holds its order, which serves every instant until a parent changes, and `poseRidingPlaces` takes it as given.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.poseRidingPlaces

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/poseRidingPlaces.ts` composes the world frames of ordered riding places at one instant. The frame of a carrier can be relative to its parent or absolute. `packages/compiler/src/internal/session/part-model/createPartPlay.ts` and `packages/film/src/internal/reader/prepareRidingPlaces.ts` supply the carriers. How a carrier moves belongs to Kinematics.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Each place is composed once.
- Shape construction: Inapplicable. The answer is a set of frames.
- Spatial queries: Inapplicable. The order selects the next place.
- Coupling: Applied. A parent stands before its children, so one pass is enough.
- Numerical decisions: Applied. Rigid frames are composed directly, and an absolute carrier needs no inversion of its parent.
- Approximation: Inapplicable. Nothing is interpolated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The caller keeps the order and asks for one instant at a time. The function holds no frame between instants, so a restored carrier gives its first frames again. Compiler composes only the chain that carries the asked place.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IJoinedLinkState.portFrame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`portFrame` supplies the world frame of a port at the asked instant to `src/internal/environment-runtime/prepareJoinedEnvironmentLinks.ts`. `packages/film/src/internal/reader/prepareCrossingRoute.ts` answers with the frames of a moving place and `src/internal/environment-runtime/environmentLayout.ts` with those of a layout at rest. A port without a frame refuses its link by name.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A routed request reads only the ports of links that its ends can reach.
- Shape construction: Inapplicable. The callback returns a frame.
- Spatial queries: Inapplicable. Names select the port.
- Coupling: Applied. Static portals are separate from the frames of an instant.
- Numerical decisions: Applied. The frame is used as it is given.
- Approximation: Inapplicable. Nothing is interpolated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A frame is read at most once within an instant and never kept for the next.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IJoinedLinkState.controlValue

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`controlValue` supplies the value of a named control at the asked instant. A link with a control opens only within its declared range, and without a value it is refused. `prepareCrossingRoute.ts` passes the controls of a shot on. The link reads the value and never moves the control.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Only a link with a control within reach asks for a value.
- Shape construction: Inapplicable. The callback returns a number.
- Spatial queries: Inapplicable. The name selects the control.
- Coupling: Applied. The value of a control is independent of the ports.
- Numerical decisions: Applied. Both ends of the range are admitted.
- Approximation: Inapplicable. Nothing is interpolated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A value is read at most once within an instant, including an absent one, and never kept for the next.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IJoinedRouteAnswer.route

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`route` finds the shortest way between two portals of the joined graph of an instant through `src/internal/environment-runtime/routeJoinedSpaces.ts`. The answer of `at` and of `joinEnvironmentLinks` carries it, and `routeAt` runs the same search on the links that matter to its ends. The search reads costs and names of any joined spaces.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Both closures in `src/environment/AutoMovieGeometryEnvironment.ts` capture the evaluated graph. The single-instant adapter in `src/internal/environment-runtime/joinEnvironmentLinks.ts` calls the same prepared `at`. For R routes over L declared links this costs L link evaluations instead of R times L. No route rereads a frame or control.
- Shape construction: Inapplicable. The answer names connectors.
- Spatial queries: Applied. In `src/internal/environment-runtime/routeJoinedSpaces.ts`, the heap orders by cost then insertion ordinal. Each settled portal before the destination contributes its base and dynamic adjacency once. A direct edge with D disconnected edges costs one edge read instead of D + 1 for a full scan.
- Coupling: Applied. The links are judged before any route of the instant.
- Numerical decisions: Applied. For legs of three quarters and one half of the largest finite length, `visitEdges` records Infinity on first discovery. A finite alternative takes precedence. If none exists, the route appends one length finding after the instant's refusals without mutating them. A disconnected destination has no cost entry and adds no finding. Equal costs keep the earlier predecessor.
- Approximation: Inapplicable. The search uses the supplied edge lengths at one instant without interpolation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Several routes of one instant share its graph, and the answer ends with the instant.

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
- Numerical decisions: Applied. Every limit is inclusive and has no tolerance, and `src/internal/environment-runtime/internalLinkRefusals.ts` compares only an overflowed span with infinity.
- Approximation: Inapplicable. Nothing is sampled.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Every instant reads the portals and links of the preparation. An instant keeps nothing for the next.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IPreparedJoinedEnvironmentLinks.routeAt

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`routeAt` answers one route at one instant and judges only the links that can connect its ends, unless the request asks for every refusal. Film uses graphAt for crossing samples. A scoped routeAt refuses an ambiguous legacy endpoint before reading state, while includeGlobalRefusals preserves all declarations in order.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. In `src/internal/environment-runtime/prepareJoinedEnvironmentLinks.ts`, `demandedEntriesFor` selects the union of the two endpoint components. After the first component index build, K selected declarations among L cost K evaluations instead of L, with no frame or control reads exclusive to the other L − K. Global refusals require all L. Scoped ambiguous endpoints and identical known base portals need zero evaluations.
- Shape construction: Inapplicable. The answer names connectors.
- Spatial queries: Applied. Connected groups of spaces select the links, and the heap of `routeJoinedSpaces.ts` the next portal.
- Coupling: Applied. Removing closed edges cannot connect separate components of the declaration graph. Merging the two selected lists by declaration ordinal preserves both ends' refusals. `evaluateEntries` retains the base index and adds dynamic adjacency. The search reads only edges leaving portals settled before the goal.
- Numerical decisions: Applied. `routeAt` returns `routeJoinedSpaces` directly. A finite route beats any overflowing candidate. An overflow-only destination adds a length refusal after the selected link findings, whereas disconnection preserves them unchanged. Film's `src/internal/reader/prepareCrossingRoute.ts` retains that finding for a lost common route and reports the actual change instant if the selected legs overflow on replay.
- Approximation: Inapplicable. This request evaluates a single state and makes no continuity inference.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The groups are built once at the first scoped request and belong to the preparation, since links without regard to their state decide them.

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
- Numerical decisions: Applied. Inner sections are judged by the body once.
- Approximation: Inapplicable. Nothing is sampled.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The handle owns its tables, and a changed graph needs a new one. Two handles share nothing, so a restored graph gives its first answers again.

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

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call builds at most one index for all its stations and keeps nothing. The solids of a layout are complete only when its stations are resolved, so no earlier index can serve, and a changed solid is read at the next call.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.reconcileTerrainBorders

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/reconcileTerrainBorders.ts` joins the ground of neighbouring parcels along a declared border and continues paths, streams and water of the same name. `environmentLayout.ts` calls it for every place with borders, and `src/internal/environment-runtime/applyTerrainBorders.ts` applies the new ground to supports, solids and drawings. The rule reads edges, height rules and names of any two parcels. A difference in height and one in slope on the same border are both told.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A parcel without a border is never prepared.
- Shape construction: Applied. A blend adds one shaped line and drops the level samples between its knots.
- Spatial queries: Applied. Only the shared edge is read, never the inside of a parcel, and names select the features.
- Coupling: Applied. Every border is sampled before any rule changes and measured after all have. A height that a corner takes from another border fades out over the blend width, so the rest of the border keeps its mean.
- Numerical decisions: Applied. Edges, heights and water levels have to agree within the weld distance of both parcels, because `src/internal/environment-runtime/walkableGroups.ts` joins floors under no wider one. A fold counts above the greatest rotation and a width above the greatest relative size of `VISUAL_APPROXIMATION_POLICY`. `src/internal/environment-runtime/prepareBorderGround.ts` reads the climb on the asked side of a crease from the ground itself.
- Approximation: Applied. `src/internal/environment-runtime/terrainBorderStations.ts` finds every stated feature on the edge. `src/internal/environment-runtime/refineBorderStations.ts` halves a stretch until the certificate that also divides the drawn mesh, `src/internal/graded-ground/boundGroundTriangle.ts`, keeps each graded ground within its tolerance of the line. A border stretch asks all beds there. `src/internal/graded-ground/divideGround.ts` asks the halves of a drawn triangle only the beds that could reach the whole. A blended stretch also has to stay within half the hidden fold over the blend. A difference that no place reads is therefore no greater than what the two drawings leave. A height grid is a parabola within a cell, which its ends and middle fix. `src/internal/environment-runtime/sampleSeamAgreement.ts` divides the seam of two walkable floors by the same bound.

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

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The convex parts of a piece are built at the first instant that needs them, and later instants read the same objects. The compiled building reads no instant and builds none. It evaluates each wall once. Film's reader takes the accepted pieces from the compiled building and evaluates each wall once for all its instants, since compiled data hold no state in time. Two evaluations share nothing.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareOccurrenceIndex

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/prepareOccurrenceIndex.ts` indexes the bounds of placed things and selects those that the volumes of several passes touch. `packages/film/src/internal/staged/prepareStages.ts`, `packages/film/src/internal/reader/prepareShot.ts` and `packages/film/src/internal/reader/selectShotOccurrences.ts` prepare it. The index knows boxes and the order of the placements. Cameras, lights and passes stay with Film.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A pass without a volume selects every thing without a search.
- Shape construction: Inapplicable. The bounds are given.
- Spatial queries: Applied. The index returns the candidates of a volume, and a thing without bounds is always selected.
- Coupling: Applied. Several passes select each thing once, in the same order whichever pass comes first.
- Numerical decisions: Applied. Closed bounds are compared as they are given, so a volume that touches a thing selects it.
- Approximation: Applied. A box can enclose a thing that the camera misses, so the selection is an upper bound and never loses a visible thing.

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
- Spatial queries: Applied. `collisionIndex` selects bounded waters, while unbounded ones and tilted outlines stay candidates in declaration order.
- Coupling: Applied. `surfaceAt` checks the plan before the level, except where the level moves the local point.
- Numerical decisions: Applied. Bed depth and level are summed as fractions before rounding. `surfaceAt` and `mediumAt` throw a `RangeError` where the law cannot resolve the phase of a distant or late place, and where the exact rounding error of adding the level exceeds the error that the law states. A distant height or a small wave on a high level could be read as a false number before.
- Approximation: Applied. The depth of one plain wave is solved with exact fractions and an enclosed cosine. That of several is bounded on divided spans, and the interval includes the rounding of every phase and term, so a late or distant route has an interval and no false number. `src/internal/environment-runtime/displacedWaterDepth.ts` encloses displaced waves by the slope and error of the law and the rounding of the level. An exhausted division leaves the interval open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each wave statement is prepared once at its first read, also where repeated members share it, and `wavesPreparedCount` counts the preparations so far. The second that was read last stays bound for each water. `src/internal/environment-runtime/prepareWaterRegions.ts` resolves the rooms once for the query and the check of open portals, so R rooms encode at most R paths. The installed place prepares one query for its state, and the layout compares rest levels without waves or an index. A query owns all of it, so another level or its undo cannot read old waves.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareEnvironmentAir

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/prepareEnvironmentAir.ts` answers which air and which falling rain a point or a line of sight meets. Air ends at the walls of its region and spills through open portals within a stated reach. `prepareEnvironmentMedia.ts` of Film uses it for the view of a camera. Haze, smoke and rain are the declared data of a region, and light transport stays outside.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A point in a region with its own air reads no spill.
- Shape construction: Inapplicable. The regions are given.
- Spatial queries: Applied. One index over the regions and one over the spills select the candidates and reach as far as the exact tests.
- Coupling: Applied. The innermost region wins and then the earliest declaration, for a point and a line by one function.
- Numerical decisions: Applied. A cover counts when its span above the point is positive.
- Approximation: Applied. Extinction that varies with height has a closed exponential integral, with its series where the exponent is below 1e-5 and the closed form would cancel.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One preparation builds at most two indexes and resolves the inherited air of each region once. Every point and line reads them. Nothing is shared between preparations, so an edited region and its undo each give the answers of a fresh one.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareHollowedMatter

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/prepareHollowedMatter.ts` hollows ground or solid matter by named regions and publishes floors, faces, mouths and thin places. `src/internal/environment-runtime/lowerHostOpenings.ts` calls it for every parcel and mass that holds a region and for a sweep that stands alone. A cave, a cellar and a duct are the same regions to it. The declaration of the host stays as it is.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Distances between hollows are measured when the table is first read. A required minimum can refuse a pair, so the preparation then measures each pair that the boxes of the triangles do not prove thick enough, and tells the thin ones in declared order.
- Shape construction: Applied. Floor queries and distances read the few flat triangles of a face, and only drawings carry the relief. Only the named slab is clipped.
- Spatial queries: Applied. An index over the triangles of a floor bounds one probe. Two hollows skip every pair of triangles whose boxes lie beyond the nearest distance so far. The boxes hold the triangles themselves, so a declared box that misses them hides nothing.
- Coupling: Applied. The relief is pinned at the rim of a face, so neighbouring faces meet.
- Numerical decisions: Applied. A triangle counts as upright by the sine between two directions of its plan, at any size, and the height at a point is read from the same directions. Two triangles are compared through the shared nearest points of a corner and a triangle and of two edges, which rescale their lengths by a power of two before they multiply them. A triangle without area is read as its nearest edge. An edge too short to be represented beside the other lengths, or a distance beyond the range, is refused with an error. The middle of a mouth without a radius and the reach of a region beyond its host are judged within the weld distance of their coordinates. A pair counts as thick enough only where the gap between the boxes, less the weld distance of the largest coordinate, reaches the minimum, and where no length of the pair can be refused. Every other pair is measured and compared with the minimum itself.
- Approximation: Applied. A declaration states an amplitude and a wavelength. The relief has four divisions for each cycle and a corner at one peak of each sign where the face holds one. It is linear between points of the wave, so it never leaves the amplitude. A wave too fine for the largest division is told.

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

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each owner lowers a coupling once and passes the rows on. A resolved coupling passes through without a copy. The function keeps no state, so an edited window and its undo each give fresh rows.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IPreparedJoinedEnvironmentLinks.graphAt

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

In `src/environment/AutoMovieGeometryEnvironment.ts`, `prepareJoinedEnvironmentLinks` exposes the indexed adjacency for one pair of qualified endpoints and one state. Film's `src/internal/reader/prepareCrossingRoute.ts` supplies riding frames and intersects available directed edges over time. Geometry decides only instantaneous reach, control and clearance. In `src/internal/environment-runtime/prepareJoinedEnvironmentLinks.ts`, `graphAt` asks for a portal list on identical endpoints because `routeJoinedSpaces` must distinguish an unknown portal from a zero-length route.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. After component indexing, `demandedEntriesFor` returns one bucket or merges two by declaration ordinal. With D disconnected one-link pairs, a query inside one pair evaluates one declaration against D for a complete instant. Neither path builds shapes or mass.
- Shape construction: Inapplicable. Port frames and body dimensions are supplied.
- Spatial queries: Applied by connectivity. Any path leaving the selected components would require a joining edge that the component walk already includes. The two endpoint buckets retain refusals from both sides even when no route links them.
- Coupling: Applied. `evaluateEntries` shares each named frame and control within the instant. `src/internal/environment-runtime/routeJoinedSpaces.ts` visits static then dynamic edges, preserving the first predecessor on equal lengths.
- Numerical decisions: Applied. Control membership requires a finite reading inside both inclusive bounds. In `src/internal/environment-runtime/prepareJoinedEnvironmentLinks.ts`, `exceedsReach` allows sixteen relative epsilons plus sixteen minimum subnormals around the measured length for the three differences and up to two nested `hypotBinary64` evaluations, each within three units in the last place. Inside this interval it places the original endpoints and limit on one integer grid before subtracting. It compares squared lengths over all axes for reach, XZ for gap and Y for sill. Equality passes. Each link uses at most three grid comparisons, skipping absent limits and stopping at a reach refusal.
- Approximation: Inapplicable to time. Film owns the intervals between supplied states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`components` constructs the buckets once per preparation on first demand. Repeated instants reuse `baseOutgoing` and replace dynamic edges and refusals. Changing a control and restoring it rereads the same declarations against the new state without writing to previous results. A changed declaration requires fresh preparation. `graphAt` builds no mesh index and retains no time samples.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IPreparedJoinedEnvironmentLinks.portalId

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

src/internal/environment-runtime/prepareJoinedEnvironmentLinks.ts registers literal occurrence and portal pairs. Film forwards this lookup from src/internal/reader/prepareCrossingRoute.ts, allowing its caller to address a moving endpoint even when its link is closed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Two nested map probes select one pair without evaluating frames, shapes or mass.
- Shape construction: Inapplicable. The input consists of names.
- Spatial queries: Inapplicable. No coordinates influence identity.
- Coupling: Applied. register includes static portals and both ends of static and moving links before assigning any qualified key. Looking only at open links would rename a portal when a gate changes state.
- Numerical decisions: Inapplicable. String equality is exact. Every ordinary spelling contains a slash. Escaping percent and slash makes colliding keys slash-free and prevents either component from containing the separator %00. No split or Unicode conversion changes a literal name.
- Approximation: Inapplicable. A missing pair returns undefined.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The closure keeps one entry per distinct pair. For P pairs and Q requests, a single registration pass and at most 2Q lookups replace Q scans of up to P pairs. Changes to declarations create a new preparation. Reads of a different state leave the registry untouched.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IPreparedJoinedEnvironmentLinks.isAmbiguousPortalId

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Film's prepareCrossingRoute checks the source then destination before asking for riding frames. Geometry's src/internal/environment-runtime/prepareJoinedEnvironmentLinks.ts records raw spellings shared by different pairs and uses that same set in graphAt and scoped routeAt.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A single membership lookup needs no link evaluation, geometry or physical properties.
- Shape construction: Inapplicable. No shapes enter the predicate.
- Spatial queries: Inapplicable. The predicate concerns identity alone.
- Coupling: Applied. register skips repeated occurrences of an identical pair before testing the legacy spelling. A second distinct pair producing that spelling makes the result permanently true for this snapshot.
- Numerical decisions: Inapplicable. Exact string membership distinguishes unknown and ambiguous names without parsing either.
- Approximation: Inapplicable. Every endpoint participates regardless of visibility or state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The preparation stores at most one ambiguous spelling per two distinct pairs. Checking both ends takes two set probes instead of scanning all pairs per crossing. Rebuilding on declaration edits removes a collision when its last competing pair disappears.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.routeJoinedSpaces

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Film's src/internal/reader/prepareCrossingRoute.ts supplies an instantaneous graph to src/internal/environment-runtime/routeJoinedSpaces.ts. Geometry selects a route and retains ordered refusals. Film owns continuity between samples.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Identical endpoints require membership and zero edges. Otherwise only adjacency from settled nodes before the destination is read. No geometry builds or mass calculations occur.
- Shape construction: Inapplicable. Link lengths come from the graph.
- Spatial queries: Applied. The heap selects the cheapest unsettled portal. Nonnegative lengths prevent a later path from lowering a settled cost. For a single edge to the destination and D disconnected links, one edge read replaces a scan of D+1.
- Coupling: Applied. In `src/internal/environment-runtime/routeJoinedSpaces.ts`, `visitEdges` reads base then dynamic adjacency. Each edge read can enqueue at most one improvement, so E reads give at most E + 1 heap insertions including the origin. Equal costs keep the first predecessor. An overflow in a dead end adds no refusal to the destination.
- Numerical decisions: Applied. Binary64 addition of nonnegative lengths is monotone. The heap settles all cheaper finite candidates before Infinity, including a cost of Number.MAX_VALUE. A missing distance accepts even an overflowing first path. Strict improvements replace it, and an infinite prefix can reach further portals without becoming finite. An absent final cost means disconnection. An infinite final cost returns empty paths and zero length with one length refusal appended to a copy of the graph findings. Neither outcome changes the graph for later queries.
- Approximation: Inapplicable to the graph traversal. No intermediate motion is inferred.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The traversal builds no index. It reuses joined.outgoing and joined.dynamicOutgoing, creating distances, predecessors and the heap for this query only. Changing either endpoint or the supplied graph cannot inherit a settled vertex or a stale predecessor.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.preparePlacementIterations

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/preparePlacementIterations.ts` maps a resolved occurrence to repeat and copy ordinals. For child layouts it also appends the authored definition path, including any selected replacement. `readEnvironmentSpace.ts` uses the reader for active parts, openings and layout diagnostics. Compiler's `compileOpeningWalls.ts` needs the same definition. `src/environment/AutoMovieGeometryEnvironment.test.ts` combines a keyed aisle, a replacement and a counted tier. That case and the Compiler shelves require current results.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only child names, keys, replacement choices and terminal copy declarations affect the answer. The lookup needs no shape builds or mass aggregations. It must avoid indexing copies of unrelated places.
- Shape construction: Definition paths are data for assembly. Reading an ordinal does not instantiate a child, opening or layout.
- Spatial queries: Literal path segments select declarations. World coordinates and spatial bounds cannot resolve equal names in different parents.
- Coupling: The selected child supplies the next scope. A keyed replacement changes both the scope and the source steps. A terminal copy adds an ordinal without selecting a new child scope.
- Numerical decisions: `src/internal/part-model/resolvePartSpace.ts` uses surviving repeat keys and the first occurrence of each copy key. Counting raw positions after a blank or duplicate key, or keeping the last copy instead, disagrees with that owner. Generated keys encode a decimal ordinal after the literal prefix.
- Approximation: Paths, ordinals and ordered findings must agree exactly. A numeric tolerance cannot repair a reference to the wrong occurrence.

The original reader accepted the wrong prefix, an empty suffix or a number beyond the declared count. `prepareRepeatMember.ts` now binds `partSpaceRepeatCount` once per generated declaration. It requires the prefix, the canonical decimal and the admitted range. The direct path selector applies the same count before emitting a generated name. Compare both directions, filtered keys and undo against independent enumeration. No current result is available.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared function owns its child and member indexes for one space revision. The public case expects zero key reads before demand and at most N through N lookups against N² for fresh readers at N = 8 and 16. A changed declaration needs a fresh reader. Terminal copies require separate demand counts. Current edit, undo and consumer comparisons are pending.

- satisfied: false

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareReplacementPaths

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the conversion from authored repeat selections to literal occurrence paths. `src/internal/part-model/prepareReplacementPaths.ts` binds one space revision for Compiler's riding supports and Film's staged replacements. The returned reader accepts a placement and returns its path unchanged when no space or no selections were supplied. It delegates other paths to `resolveOccurrencePathForReplacement.ts`. Space admission owns repeat errors and consumers report unmatched placements. No independent result yet covers all three readers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Preparation performs no expansion. For N distinct placements addressing R distinct repeated declarations it requests at most R expansions. N independent readers of one repeated cabin would request N. No model, mass or geometry build contributes to path identity.
- Shape construction: The result selects an occurrence already assembled by the space resolver. The reader needs no meshes, outlines or transformations.
- Spatial queries: Literal string segments, including embedded slashes, determine membership. A linear name search for N different placements through the last of S siblings inspects NS names. `prepareReplacementPaths.ts` now resumes the ordered search at the next unread sibling. After at most S name reads it can resolve all subsequent names from the same list, including misses. A list with one entry uses direct comparison, so N probes still read N singleton names. No geometric search or approximate matching applies.
- Coupling: Each enclosing selection determines the next space through its keyed override or default child. A terminal copied placement consumes its remaining selection. Reusing key lists does not reorder selections or combine siblings.
- Numerical decisions: The reader delegates admission to `AutoMovieGeometryEnvironment.expandPartSpaceRepeat`. The declared ordinal addresses the surviving literal keys. Materializing a generated repeat with 2³²−1 members for a single ordinal would allocate billions of unused strings. The compact request retains the validated count and prefix and derives each requested key directly. Empty expansions are shared as well. Invalid and missing selections must agree with the direct path and the owning diagnostics.
- Approximation: No interpolation or fitting is allowed. Compare every path segment, repeat order, selected copy and downstream finding exactly against independent occurrence enumeration.

`packages/compiler/src/internal/session/part-model/bindRidingSupports.test.ts` expects one expansion for multiple cabin passengers. It does not by itself prove public reader isolation. The Geometry public suite needs comparisons across different spaces sharing placements, keyed replacements, rejected keys and restoration. No current check or independent review is recorded.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned function alone owns its placement and expansion maps. It creates each on first demand and retains at most one entry per distinct queried placement and one per encountered repeat. `indexOf` stores one first ordinal per name in the scanned prefix, keyed by the immutable list. Unvisited children and terminal copies need no index. A repeated placement returns the same resolved array. A different placement can use the same expansion. An absent space or an unselected placement bypasses both maps. New readers share no maps, including after an edit or undo. Count cold, repeated and restored expansions and compare paths and ordered consumer findings with fresh resolution. These controls have not run.

- satisfied: false

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.replacementPath

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/environment/AutoMovieGeometryEnvironment.ts` delegates to `src/internal/part-model/resolveOccurrencePathForReplacement.ts` with the public repeat expander. Compiler's `prepareReplacementPaths.ts` and Film's `prepareStagedScene.ts` need literal occurrence segments for a staged replacement. With no space or no iterations the given path passes through. `packages/compiler/src/internal/session/part-model/bindRidingSupports.test.ts` selects a cabin by ordinal. A direct public Geometry control is still needed.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only names, enclosing repetitions and an addressed copy can change the path. No part model, pose, shape or mass is required. A direct path needs zero repeat expansions. `directMember` uses `partSpaceRepeatCount` for a generated ordinal. It constructs one selected key against K prefixed strings in full expansion, and zero on an invalid index. Explicit keys still use ordered admission.
- Shape construction: The resolver returns strings for matching an existing placement. It has no reason to construct a second occurrence.
- Spatial queries: Child names and literal member keys determine identity. Slashes within a key remain part of that segment. Spatial proximity cannot substitute for the selected member.
- Coupling: Each consumed ordinal selects a repeat key before descending into its keyed override or default child. A remaining ordinal at a copied leaf must select the actual copy. An already expanded path must not duplicate its literal key.
- Numerical decisions: `expandPartSpaceRepeat` supplies surviving literal keys. `partSpaceRepeatCount` applies the same count and span rules on direct and prepared paths. The resolver reads the resulting ordinal. The declaring space owns repeat findings and the consumer owns an unresolved replacement. This string-only return cannot carry a new diagnostic.
- Approximation: Selection is discrete. Compare compact and expanded paths exactly, including a keyed child whose replacement has another repeat and a terminal copy.

`resolveOccurrencePathForReplacement.ts` now appends a selected terminal copy key only when one ordinal and one place name remain. A path with a literal copy keeps its suffix. The riding support case, direct public path cases, Film matching and independent review remain unverified.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The direct selector now takes just a placement and optional space. It computes only the visited selections and keeps no state. The former caller-supplied map could retain obsolete keys after edits. Compiler and Film now bind `prepareReplacementPaths` for repeated reads. The Compiler riding support case expects one expansion for N passengers where independent full expansions would require N. Compare those paths, ordered findings and counts across changed and restored spaces on the same revision. No current execution or independent proof establishes reuse and undo.

- satisfied: false

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.applyChoices

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/applyEnvironmentChoices.ts` projects an already selected occurrence onto a static declaration. Compiler's `evaluateEnvironmentAxisChanges` and Film's `prepareEnvironmentTimelines` use the same literal child and repeat keys. Staging owns event times. An absent layout leaves the input unchanged. The root and repeated layouts are exercised in `src/internal/environment-runtime/applyEnvironmentChoices.test.ts`. In an earlier check, the two Geometry cases passed. The Compiler cases for a repeated occurrence and grouped changes passed in an earlier check.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed. Only declaration choices change. No model, solid or mass is requested.
- Shape construction: Reviewed. This operation copies the path to a layout before construction. It never builds a face.
- Spatial queries: Reviewed. Literal child lookup uses declaration order and no spatial rejection.
- Coupling: Reviewed. The caller supplies resolved choices. The operation has no unknown coordinates to solve.
- Numerical decisions: Reviewed. Member keys are literal strings. This operation performs no geometric predicates.
- Approximation: Reviewed. The operation preserves all unselected values exactly. The public operation test compares the restored declaration and the unchanged siblings at 8 and 16 children. The earlier check passed both sizes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each visited child array is copied only when its selected descendant changes. Every unselected sibling retains its identity. The public operation test compares zero copied siblings against a whole copy and checks the original after undo. Geometry retains nothing. Film owns the scoped layouts and their dependencies for one production. In an earlier Film check, `filmPlacesConsumers.test.ts` compared two shared requests with 16 and 32 requests from isolated plays. `prepareStages.test.ts` checked failed uses and independent scopes at both sizes. These counts establish no elapsed speedup.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.install

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/installEnvironment.ts` registers source discovery, element lowering, layout and prepared place queries in the caller's registry. Selection in `readEnvironmentSource` precedes model discovery. `selectFurnishing` follows dependencies after overrides. `environmentInput` and `readEnvironmentSpace` forward the source and literal occurrence paths and repeat ordinals for nested findings. Compiler's `AutoMovieCompilerEnvironment.test.ts` covers missing models, duplicate uses, keyed limits and warnings. `src/environment/AutoMovieGeometryEnvironment.test.ts` exercises public registration. The earlier registration passes predate the current consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: `environmentElementResults` separates appearance from element lowering. The earlier selection included a repaint with zero lowerings at four and eight masses versus five and nine fresh entries including a lamp. Independent bindings are preserved when optional support chains are absent.
- Shape construction: `prepareGroundShapes` omits world height graphs on vertical decks. `turnedLayer.test.ts` uses a turned bridge and a two-contact body. `bindOpeningSizes` combines the wall cut with slot limits without resizing the placed filling. `layPassage.ts` measures the clear anchors at the fitted ends. `installEnvironment.bindRoutes` retains a section reader per installed opening and narrows the requested portals and end sections.
- Spatial queries: `collisionIndex` and the ground, room, link and water readers serve separate query demands. The turned route must use local ground. `prepareWaterQuery` now binds rooms once for water surfaces and portal comparisons. Layout alone checks rest levels without spectra.
- Coupling: Static layout precedes the posed place and its route, visibility and medium probes. A furnishing needing an interior, threshold or prop still participates in joint layout. `bindRoutes` checks occupied open stops, measured opening widths or joint departures from home. A closed connector cannot enter either search in `planLinkRoute`. Compare two differently posed instances of the same model with a fresh layout, including both fitted ends.
- Numerical decisions: `environmentCarrier.test.ts` covers stationary knots, adjacent representable parameters and curvature overflow in `carrierBends.ts`. Subdivision exhaustion yields an unresolved finding. Repeat and copy indices must agree with the actual expanded order.
- Approximation: `carrierBends` uses a second derivative bound times the squared interval length divided by eight. The carrier case compares each published chord to the 0.001 metre drawing limit. This does not cover unrelated route or medium decisions.

Earlier selections recorded 24 and 17 passing cases. The historical Compiler comparison timed out. Current registration, occurrence, opening, water and downstream checks and independent review remain outstanding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`RetainedSnapshot` uses a private entry scoped to an installation. Compiler controls retention. Solids, drawings, link graphs and water queries belong to the retained state and are prepared on demand. For E fitted ends on D installations the section map requires at most D preparations versus E independent preparations. The first route request builds outgoing adjacency at most once for its graph. Verify closure edits and restoration against a fresh installation. `installEnvironment.test.ts` covers unchanged keys and edits. The earlier `environmentElementResults.test.ts` comparison recorded zero scene reads for a move at four and eight furnished entries against twenty for four. The shared watch previously reported errors elsewhere. Reestablish fresh parity, ordered findings and one new or zero retained builds across edits, failed edits and undo on the current revision.

- satisfied: false

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.evaluateSights

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns evaluating demanded static visibility relations through portal-clipped openings via `environmentSight` in `src/internal/environment-runtime/environmentSight.ts`, serving film framing, staging, and line-of-sight verification across arbitrary environments. Earlier checks passed in `src/environment/AutoMovieGeometryEnvironment.test.ts` (`3/3` passed previously) and `src/internal/environment-runtime/environmentPublicRemediation.test.ts` (`12/12` passed previously).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and verified in `AutoMovieGeometryEnvironment.test.ts` and `environmentPublicRemediation.test.ts`; performs zero region lookups when `props.demands` is empty (`regionReads === 0`) and casts exact `gridSize^2` rays (`raysCast === 64` for `gridSize: 8`).
- Shape construction: Reviewed and inapplicable; static visibility query over compiled openings and occluders.
- Spatial queries: Reviewed and verified in `environmentPublicRemediation.test.ts`: shares reach cones and prunes 12 distant boxes cleanly, identifying `primaryBlocker === "ball"` with valid `[min, max]` visibility share bounds.
- Coupling: Reviewed; evaluates each sight demand independently in static space without motion compilation.
- Numerical decisions: Reviewed and verified across sphere/box occluders and edit/undo parity in `AutoMovieGeometryEnvironment.test.ts` and `environmentPublicRemediation.test.ts`.
- Approximation: Reviewed and inapplicable; exact portal-clipped ray grid visibility query.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches; prepares per-call portal/occluder structures only when `demands` is nonempty (`regionReads === 0` when empty) with previously verified edit/undo parity (`AutoMovieGeometryEnvironment.test.ts` `3/3` passed previously).

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.checkBackdropDistance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns checking a piecewise-linear camera path against a backdrop's minimum viewing distance via `environmentSight.checkBackdropDistance` using analytical segment-to-AABB distance intervals without sampling the path at fixed time steps. Earlier checks passed in `src/environment/AutoMovieGeometryEnvironment.test.ts` (`3/3` passed previously) and `environmentPublicRemediation.test.ts` (`12/12` passed previously).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; checks only the supplied camera path segments against the backdrop AABB without building scene meshes.
- Shape construction: Reviewed and inapplicable; analytical distance interval query.
- Spatial queries: Reviewed; uses closed-form segment-to-AABB minimum distance per path segment rather than dense point sampling.
- Coupling: Reviewed and applied in closed form per path segment.
- Numerical decisions: Reviewed and verified in `environmentPublicRemediation.test.ts` across scales `1`, `2^-40`, and `2^600` (breach interval `[1/6, 5/6]` within `1e-12`), exact tangency (`minimumDistance === 2`, `0` breaches), and two breaches at `t = 1e6` separated by `1e-5` s remaining distinct.
- Approximation: Reviewed and inapplicable; analytical piecewise-linear segment distance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches; previously verified edit/undo parity in `AutoMovieGeometryEnvironment.test.ts` (`3/3` passed previously).

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.bindPartSpaceQuantities

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/part-model/bindPartSpaceQuantities.ts` binds named values, draws and expressions and applies the composed space scale through `scalePartSpacePayload.ts` on both the scale-only and expression paths. `ENVIRONMENT_KINDS.ts` reads row replacements by group key and piece ID, and outline replacements by station key. A literal name such as `seed` previously suppressed scaling of its entire replacement. The scaler must reach the same part use as the furnishing reader while leaving actual seeds unchanged. The earlier public and remediation results predate this case.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The binding pass changes metric payloads and embedded use scales without constructing meshes or aggregating mass. An identity scale returns the supplied layout. A nonidentity scale visits each selected map entry once per traversal.
- Shape construction: Layout binding supplies dimensions to later assembly. It composes the space scale onto a replacement use and scales the receiver's maximum sizes in layout units. A model reference remains opaque.
- Spatial queries: Lookup depends on literal names, including names equal to schema fields. No coordinate search or hierarchy can determine which replacement the name selects.
- Coupling: `scaleLayoutNode` must consume two literal levels in a keyed row and one in an outline relation before interpreting model fields. `overrides` and `anchors` each retain one literal level. Schema interpretation resumes at the value so nested part uses scale once and genuine opaque fields remain untouched.
- Numerical decisions: `evaluatePartExpression` and `drawModel` own expression and draw decisions. Literal names cannot alter a unit or trigger a numerical branch. Compare the resulting scale with the product of the enclosing scale and the supplied part scale.
- Approximation: No fitting or interpolation is involved. Compare a neutral key with `seed`, `part`, `rotation` and `__proto__` at each legal level. Require equal metric results and exact preservation of names, metadata and ordered diagnostics.

`src/environment/AutoMovieGeometryEnvironment.test.ts` covers binding and `environmentPublicRemediation.test.ts` covers 64 and 128 level chains. Those controls do not establish literal replacement parity. The Geometry owner needs public row and outline comparisons on both binding paths and current consumer results.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Literal maps use the existing copy-on-change traversal. `copyPrefix` retains earlier entries and `setOwnProperty` preserves an own `__proto__` entry. Unchanged subtrees keep their identity. The old public idempotence result does not establish keyed behavior. Compare repeated binding, a scale edit and undo with fresh binding, including unchanged reference payloads and ordered findings. No current run or independent review covers this change.

- satisfied: false

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.expandPartSpaceRepeat

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/part-model/expandPartSpaceRepeat.ts` returns the ordered surviving literal member keys and the relative findings for a child relation. A count or a span supplies the number of prefixed members. `preparePlacementIterations` also needs this count to distinguish an actual occurrence from an out-of-range ordinal. Rebuilding the entire key array to check one generated ordinal would allocate up to 2³² − 1 strings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A full expansion emits K keys and no models or mass. Separate the cardinality law in `partSpaceRepeatCount.ts` so a generated member lookup needs zero strings for siblings. Literal keys still need a first-occurrence set.
- Shape construction: Only assembly constructs children. A zero count yields no members and differs from a refused declaration by its findings.
- Spatial queries: Membership is by literal identity. Blank and duplicate failures retain their source indices. No geometric index or tolerance applies.
- Coupling: The generated count depends on the length and spacing together. Invalid dimensions have independent findings before division. Key and count alternatives keep their declaration precedence.
- Numerical decisions: An integer quotient can be a rounded-up value, including at 2³² where rejecting immediately could discard a representable count. Compare that integer times spacing against length on a common binary64 grid. A noninteger quotient within the array limit cannot round across an integer without landing on it.
- Approximation: No fitting applies. The `environmentPublicRemediation.test.ts` span case includes 1 divided by binary64 0.1, whose real floor is 9. Compare adjacent integer boundaries and subnormal spans with independent exact division. The earlier 12-case run predates this implementation.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The direct operation returns a fresh list and findings. The prepared replacement reader owns one expansion per encountered declaration. `src/environment/AutoMovieGeometryEnvironment.test.ts` covers explicit keys, counts and spans. The earlier three public passes predate the shared count. Current generated membership, restoration and ordered findings remain unverified.

- satisfied: false

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareLoadedDeck

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns building walkable ground patches, collision shapes, and prepared `ground`/`route` readers from a neutral loaded 3D deck spine (such as a settled bridge deck) in `AutoMovieGeometryEnvironment.ts` and `src/internal/environment-runtime/loadedDeckGround.ts` without importing any physics solver. Earlier checks passed in `src/environment/AutoMovieGeometryEnvironment.test.ts` (`3/3` passed previously) and `environmentPublicRemediation.test.ts` (`12/12` passed previously).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and verified; preserves usable deck bays alongside indexed findings when any bay is degenerate, prepares `environmentGround` once over resulting patches, and avoids copying `shapes` in `route` unless extra `obstacles` are supplied.
- Shape construction: Reviewed; builds bay ground patches and collision shapes from spine nodes, width, and optional depth, digesting forms with `digestPlainContent`.
- Spatial queries: Reviewed; delegates ground probes to `environmentGround` and route queries to `askRoute`.
- Coupling: Reviewed; decouples neutral loaded deck geometry from any physics runtime.
- Numerical decisions: Reviewed and verified in `environmentPublicRemediation.test.ts`: rejects `NaN` width (`success: false, value: null`) and anchors far-origin `2^50` bays cleanly (`mid.height === 33/64` within `1e-12`).
- Approximation: Reviewed and inapplicable; exact bay polygon geometry from supplied spine nodes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with zero global, `WeakMap`, input-attached, or argument-passed caches in `loadedDeckGround.ts`; builds `patches`, `shapes`, and `environmentGround` once per deck spine and reuses them across repeated `ground` and `route` queries with previously verified edit/undo parity (`AutoMovieGeometryEnvironment.test.ts` `3/3` passed previously).

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.ILoadedDeckReader.ground

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`ILoadedDeckReader.ground` is the prepared world-point ground sampler returned by `prepareLoadedDeck`, delegating directly to the prepared `environmentGround` index over the loaded deck's patches. Earlier checks passed in `src/environment/AutoMovieGeometryEnvironment.test.ts` (`3/3` passed previously) and `environmentPublicRemediation.test.ts` (`12/12` passed previously).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and verified; probes only the deck's prepared ground index (`0` height on deck, `null` off deck) without rebuilding patches or running route planning.
- Shape construction: Reviewed and inapplicable; ground sampling query.
- Spatial queries: Reviewed; reuses the spatial index built once inside `prepareLoadedDeck`.
- Coupling: Reviewed and applied via closure over `environmentGround`.
- Numerical decisions: Reviewed and verified at far-origin `2^50` (`33/64` within `1e-12`) in `environmentPublicRemediation.test.ts`.
- Approximation: Reviewed and inapplicable; exact patch height sampling.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses the prepared `environmentGround` reader built once in `prepareLoadedDeck` with zero patch rebuilds across repeated probes and zero global, `WeakMap`, input-attached, or argument-passed caches (`AutoMovieGeometryEnvironment.test.ts` `3/3` passed previously).

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.ILoadedDeckReader.route

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`ILoadedDeckReader.route` is the prepared route-planning method returned by `prepareLoadedDeck`, delegating to `askRoute` over the deck's prebuilt collision `shapes` plus optional per-request `obstacles`. Earlier checks passed in `src/environment/AutoMovieGeometryEnvironment.test.ts` (`3/3` passed previously).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and verified in `AutoMovieGeometryEnvironment.test.ts`; reuses `shapes` directly without array allocation when `obstacles` is omitted, concatenating only when extra obstacles are passed (succeeds clear, fails blocked, matches clear again after obstacle removal).
- Shape construction: Reviewed and inapplicable; route query over prepared collision shapes.
- Spatial queries: Applied in `src/internal/route-plan/planRoute.ts`. The first direct goal precedes all later ties. The cost of a neighbouring move plus its remaining planar distance uses the queue's binary64 operations and omits only nonnegative terms. Only a winning direct trial can bypass those neighbours. For 8 and 16 spacings, `planRoute.test.ts` bounds height reads at 23 and 40 including all final samples. The earlier control used 57 and 90, or 61 and 94 with endpoint turns. Both versions returned identical routes and ordered findings in isolated tests including obstacle detours and refusal.
- Coupling: Applied in `prepareRouteBody.ts`. Centred contacts make a round body's support independent of yaw. A turn changes only its half-angle rotation. The direct-route test checks the intermediate piece and final facing after turns of 90 and 180 degrees.
- Numerical decisions: Applied in `prepareRouteGround.ts`. Strict interiors of axis-aligned rectangles need no ray test. The 16 and 32 interior probes in `planRoute.test.ts` reread no boundary coordinates, compared with 128 reads for 16 probes before the change. Holes, welded rims and a skew quadrilateral retain the general tests.
- Approximation: Reviewed in `prepareRouteLegs.ts`. The final measurement keeps the half-gap sampling interval and clearance refinement. In `prepareRouteLegs.test.ts`, two contacts require four source coordinate reads and no skip checks over 16 or 32 full steps. At 16 steps the control used 282 reads and 32 checks. Trial and full results agree for the tested leg.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses prebuilt deck `shapes` across repeated `route()` requests with zero deck geometry rebuilds, zero global/WeakMap/input/argument caches, and previously verified edit/undo fresh parity (`AutoMovieGeometryEnvironment.test.ts` `3/3` passed previously).

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareLinkRouteGraph

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/prepareLinkRouteGraph.ts` binds a compiled graph for callers reusing portal IDs or space IDs. `installEnvironment.ts` now passes the occurrence's fitted portals and links. Earlier four public cases on an earlier working tree covered raw graph reuse. They cannot establish the fit and closure paths.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One pass over P portals builds the two endpoint lookups. An unknown endpoint or an already satisfied trip needs no link rows. The first request for outgoing links scans L links. N independent nonempty trips would scan NL.
- Shape construction: Adjacency refers to supplied links. It neither constructs geometry nor measures mass. The installation owns fitting before this index sees the graph.
- Spatial queries: A row holds every valid outgoing link in declaration order and one support bucket per link. The first section requiring support other than floor determines its bucket. Endpoints missing from the portal map exclude a link. No tree or geometric tolerance resolves an ID.
- Coupling: Body dimensions, live availability, sites and depths affect admission. They do not determine the static portal order. Reuse the frozen handle only for the same graph.
- Numerical decisions: Integer portal positions follow the input array. Bucket filtering precedes physical trials, which must still inspect all required sections. Compare the strict traversal with full row enumeration, including mixed support.
- Approximation: None of the indexes approximate a path. Compare piece IDs, selected endpoints and refusal order with a fresh graph after an opening changes and after restoration.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`src/environment/AutoMovieGeometryEnvironment.test.ts` requires one outgoing build across 16 and 32 trips and zero before demand. `installEnvironment.bindRoutes` retains one prepared graph for its fitted state. A new graph invalidates the handle. Restoring the same original graph may reuse its reader. The new installed path and independent counts are unverified.

- satisfied: false

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.planLinkRoute

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/planLinkRoute.ts` searches a compiled portal graph against the body's travel manners and returns route pieces or ordered `ILinkRouteError` findings. `installEnvironment.bindRoutes` now supplies fitted clearances and an availability predicate. A shut gate must stay out of both strict and least-breach paths. Earlier public and Geometry suite passes predate this integration.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: `trialOf` checks availability before looking up a trial or invoking `evaluateLink`. A closed connector needs no site, water or opening observer calls. For A distinct available links examined by several searches, at most A trials perform section work. Availability may still be consulted on each visit.
- Shape construction: Installed openings supply the limiting width and height at each fitted end. The route search uses these values without rebuilding a wall, moving a joint or computing mass.
- Spatial queries: The index heap relaxes reachable portals. The strict search visits eligible support buckets and the fallback can inspect all rows. Compare route lengths, ordered connector IDs and reachability with exhaustive paths through the same admissible arcs.
- Coupling: Both searches reuse a link's trial within the request. A missing hold, out-of-range turn or water-depth uncertainty affects its own section. No change of body dimensions can reopen a physically closed connector.
- Numerical decisions: Use the original inclusive bound for admission before subtracting any excess for ranking. A fluid interval straddling the limit is unresolved. A lower endpoint above the limit proves a breach. The public water cases and `waterWaveParity.test.ts` exercise both outcomes.
- Approximation: `routeTurnRadius.ts` and the link centreline determine the geometry. No fit replaces the section tests. Graph feasibility alone cannot prove continuous clearance of a moving body.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepareLinkRouteGraph` is reused only when the handle belongs to the supplied graph. The trial map belongs to a single search request. `src/environment/AutoMovieGeometryEnvironment.test.ts` covers 16 and 32 trips and edited handles. Compare reopening, both fitted ends, restored routes and all callback counts with fresh `planLinkRoute.test.ts` and installation controls. These paths remain unverified.

- satisfied: false

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IPlanLinkRouteProps.resolveSite

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The optional `resolveSite` callback supplies a placed contact site to a holds section. `src/internal/environment-runtime/planLinkRoute.ts` reads it inside `evaluateLink`. A missing site produces the `missing-site` finding. The three historical public passes predate the new availability gate.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A closed connector or a candidate without holds reads zero sites. An available evaluated section requests each referenced position in order. Count site calls against unconditional evaluation of the same closed links.
- Shape construction: The callback returns world points. It does not require a collider, an assembled model or a mass calculation inside the route search.
- Spatial queries: Literal site and occurrence names identify the point. Nearest-site search could return a different hold and is inapplicable.
- Coupling: The hold sequence fixes the travel path for the same trial that checks reach. The caller supplies the pose at the requested instant.
- Numerical decisions: A null site cannot define a distance. Preserve its identifying path and check adjacent reach limits against the measured positions.
- Approximation: The search does not interpolate missing sites. Compare the published polyline and refusal sequence with supplied positions in `src/environment/AutoMovieGeometryEnvironment.test.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Within one request the trial retains the resolved holds for later ranking. A new instant must read the new pose. Compare changed, restored and missing sites with a fresh request, including zero calls behind a closed connector. The former public callback counts do not establish this integration.

- satisfied: false

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IPlanLinkRouteProps.fluidDepth

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/planLinkRoute.ts` accepts the caller's depth for a section and link. The installed reader supplies the prepared water query. The fallback must exclude a closed passage before requesting a depth. The earlier three public cases do not prove this branch.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: `readDepth` is lazy. A section without a depth limit and an unavailable link require zero readings. A measured depth is reused across the eligible manners of the section, against one independent read per manner.
- Shape construction: The callback supplies a scalar or interval. No water surface or mass is built by the route planner.
- Spatial queries: The caller owns the water region search. The route planner passes the section and link together so the reader can use the actual support and span.
- Coupling: A body limit and the measured depth jointly decide admission. A prepared wave field can serve more than one section. Each section retains its own depth.
- Numerical decisions: An interval of [0.4, 1] meets limit 1. An interval of [0.8, 1.2] leaves it unresolved. An interval of [1.25, 1.5] proves a breach. Inverted intervals become [0, Infinity]. Compare with the public interval cases and `waterWaveParity.test.ts`.
- Approximation: No midpoint estimate replaces an undecided interval. Keep `UnresolvedWaterDepth` distinct from an unavailable or absent measurement.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The per-section reading and per-link trial end with the request. The water reader belongs to the installation. Repeat with a changed level, undo and a closed gate and compare all callback visits and findings with fresh `src/environment/AutoMovieGeometryEnvironment.test.ts` controls. No same-revision result is available.

- satisfied: false

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IPlanLinkRouteProps.onLinkOpened

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/environment-runtime/planLinkRoute.ts` notifies the optional observer at the start of a strict `evaluateLink` trial. An unavailable arc must be discarded before that call. The earlier three public cases cover the observer on an unmodified graph.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Omitting the callback needs zero observer calls. Each distinct available link first evaluated in strict mode contributes one notification. Revisiting a trial and scanning an unavailable link contribute none.
- Shape construction: An observation receives the graph's existing link. It constructs no route shape or mass.
- Spatial queries: Strict traversal follows eligible support rows. The observer receives no unreachable or filtered arc. Compare its sequence with the independently ordered reachable row traversal.
- Coupling: The observer exposes work without changing the chosen manner. Least-breach evaluation alone produces no strict notification.
- Numerical decisions: The decision is a discrete branch on availability, previous trial and strict search mode. No numerical tolerance or exact geometric predicate applies.
- Approximation: Count every call in order. Sampling observer calls would hide duplicates and is inapplicable.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The observer is taken from the current request. A prepared graph retains no observer or history of opened links. `src/environment/AutoMovieGeometryEnvironment.test.ts` expects at least two visits on its eligible route. Reopen and close a fitted passage and compare the exact sequence with cold requests. Current results are pending.

- satisfied: false

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.measureRoomFacesVolume

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns measuring static enclosed room volume (m^3) and total interior surface area (m^2) from inward-facing room faces (`#8812 / #8835`) in `src/internal/environment-runtime/measureRoomAcoustics.ts` for acoustic decay consumers across arbitrary room shapes. Earlier checks passed in `src/environment/AutoMovieGeometryEnvironment.test.ts` (`3/3` passed previously) and `environmentPublicRemediation.test.ts` (`12/12` passed previously).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and verified; integrates volume and surface area in one pass over room faces without building render meshes or spatial indices.
- Shape construction: Reviewed and inapplicable; static volume and area integration.
- Spatial queries: Reviewed and inapplicable; linear face pass.
- Coupling: Reviewed and applied via divergence theorem in closed form.
- Numerical decisions: Reviewed and verified in `environmentPublicRemediation.test.ts`: first-vertex reference shift preserves exact volume `1.0` at far-origin `1e9 m` (`<= 1e-9`) and exact volume `2^-45` on a miniature `2^-15 m` cube (`<= 2^-90`).
- Approximation: Reviewed and inapplicable; exact polygonal divergence-theorem integration.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`AutoMovieGeometryEnvironment.test.ts` `3/3` passed previously).

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IRoomLocator.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IRoomLocator.at` queries which prepared room region contains a world point using the BVH prepared once by `prepareRoomLocator`, resolving inner `inside` precedence and earliest-declared tie-breaking (`#8812 / #8835`). Earlier checks passed in `src/environment/AutoMovieGeometryEnvironment.test.ts` (`3/3` passed previously) and `environmentPublicRemediation.test.ts` (`12/12` passed previously).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and verified in `environmentPublicRemediation.test.ts` (`N = 8, 16` rooms): misses read `0` room faces (`faceReads === 0`), and hits read only the winning room's faces without touching sibling rooms.
- Shape construction: Reviewed and inapplicable; point-in-room containment query.
- Spatial queries: Reviewed and verified; uses the prepared BVH over region bounds once to prune non-overlapping rooms.
- Coupling: Reviewed; shares containment and precedence rules with `roomOfPoint` (verified identical in `AutoMovieGeometryEnvironment.test.ts`).
- Numerical decisions: Reviewed and verified across `N = 8, 16` rooms and `roomOfPoint` parity.
- Approximation: Reviewed and inapplicable; exact containment test.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses the prepared room BVH and lazily computed frozen room summaries across repeated `at` and `measure` probes with `0` extra face reads after first hit and zero global, `WeakMap`, input-attached, or argument-passed caches (`environmentPublicRemediation.test.ts` `12/12`, `AutoMovieGeometryEnvironment.test.ts` `3/3`).

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IRoomLocator.measure

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IRoomLocator.measure` reads the enclosed volume, surface area, faces, and open sides for one prepared room region id without recomputing geometry on repeated sound-event lookups (`#8812 / #8835`). Earlier checks passed in `src/environment/AutoMovieGeometryEnvironment.test.ts` (`3/3` passed previously) and `environmentPublicRemediation.test.ts` (`12/12` passed previously).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and verified in `environmentPublicRemediation.test.ts` and `AutoMovieGeometryEnvironment.test.ts`: computes volume lazily on first demand and returns the exact same frozen summary object (`m0 === m1`) with `0` additional face reads (`faceReads === readsAfterHit`).
- Shape construction: Reviewed and inapplicable; acoustic summary readout.
- Spatial queries: Reviewed and inapplicable; direct map lookup by `spaceId`.
- Coupling: Reviewed; shares `measureRoomAcoustics` cleanly with `measureRoomFacesVolume`.
- Numerical decisions: Reviewed; inherits first-vertex-shifted volume precision from `measureRoomAcoustics`.
- Approximation: Reviewed and inapplicable; exact divergence-theorem summary.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses lazily cached frozen room summaries scoped strictly to the prepared `IRoomLocator` instance (`m0 === m1`, `0` additional face reads across repeated calls) with zero global, `WeakMap`, input-attached, or argument-passed caches (`AutoMovieGeometryEnvironment.test.ts` `3/3`, `environmentPublicRemediation.test.ts` `12/12`).

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareRoomLocator

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing room bounds, lazy acoustics summaries, and a spatial BVH once for repeated acoustic and point-containment queries across sound events (`#8812 / #8835`) in `src/internal/environment-runtime/prepareRoomLocator.ts`. Earlier checks passed in `src/environment/AutoMovieGeometryEnvironment.test.ts` (`3/3` passed previously) and `environmentPublicRemediation.test.ts` (`12/12` passed previously).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and verified in `environmentPublicRemediation.test.ts` (`N = 8, 16` rooms): defers all room face volume reads during preparation (`faceReads === 0`), reads `0` faces on misses, and caches each hit room's summary once (`m0 === m1`, `0` repeat reads).
- Shape construction: Reviewed and inapplicable; spatial index and lazy summary preparation.
- Spatial queries: Reviewed and verified; builds one BVH over region bounds once to prune non-overlapping rooms.
- Coupling: Reviewed; separates preparation from repeated per-event probes.
- Numerical decisions: Reviewed and verified via `measureRoomAcoustics` precision controls (`1e9 m` and `2^-15 m` cubes).
- Approximation: Reviewed and inapplicable; exact bounds and divergence-theorem measures.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with zero global, `WeakMap`, input-attached, or argument-passed caches in `prepareRoomLocator.ts`; builds the room BVH once and lazily computes/reuses frozen acoustics summaries per queried room (`faceReads === 0` at prep, `0` extra reads on repeat `measure()` across `N = 8, 16` in `environmentPublicRemediation.test.ts` `12/12` and `AutoMovieGeometryEnvironment.test.ts` `3/3`).

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.roomOfPoint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns one-shot point-in-room resolution with inner-`inside` precedence and earliest-declared tie-breaking (`#8812 / #8835`) in `src/internal/environment-runtime/roomOfPoint.ts`. Earlier checks passed in `src/environment/AutoMovieGeometryEnvironment.test.ts` (`3/3` passed previously) and `environmentPublicRemediation.test.ts` (`12/12` passed previously).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and verified in `environmentPublicRemediation.test.ts` (`N = 8, 16` rooms): checks only region containment for the single query point without building a transient BVH or computing acoustic volumes, reading `<= 3` faces total (`O(1)` regardless of room count).
- Shape construction: Reviewed and inapplicable; one-shot containment query.
- Spatial queries: Reviewed and verified; skips regions whose world bounds exclude `point` before face containment tests.
- Coupling: Reviewed; shares containment and precedence semantics with `prepareRoomLocator.at`.
- Numerical decisions: Reviewed and verified; matches `prepareRoomLocator.at` identically in `AutoMovieGeometryEnvironment.test.ts`.
- Approximation: Reviewed and inapplicable; exact containment test.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless one-shot query with zero global, `WeakMap`, input-attached, or argument-passed caches; reads `O(1)` faces for the single winning room while multi-probe callers reuse `prepareRoomLocator` (`environmentPublicRemediation.test.ts` `12/12`, `AutoMovieGeometryEnvironment.test.ts` `3/3`).

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.orderRidingPlaces

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns topological parent-before-child ordering and cycle detection for riding-place hierarchies (`#8811`) in `src/internal/environment-runtime/orderRidingPlaces.ts`, keeping non-cyclic outside places intact beside cycle diagnostics. Earlier checks passed in `src/environment/AutoMovieGeometryEnvironment.test.ts` (`3/3` passed previously) and `environmentPublicRemediation.test.ts` (`12/12` passed previously).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and verified in `environmentPublicRemediation.test.ts`: orders a 2000-node riding chain iteratively in linear `O(V + E)` time without recursion overflow or rigid-frame composition.
- Shape construction: Reviewed and inapplicable; DAG topological sort.
- Spatial queries: Reviewed and inapplicable; graph ordering only.
- Coupling: Reviewed and applied cleanly so `poseRidingPlaces` evaluates each riding link once in parent-before-child order.
- Numerical decisions: Reviewed and inapplicable; purely symbolic node ID graph sorting.
- Approximation: Reviewed and inapplicable; exact topological order and cycle partition.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches; callers prepare `order` once per hierarchy and reuse it across every instant's `poseRidingPlaces` call (`AutoMovieGeometryEnvironment.test.ts` `3/3`, `environmentPublicRemediation.test.ts` `12/12`).

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.poseRidingPlaces

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns composing world rigid frames for a topologically ordered riding-place tree at one instant (`#8811`) in `src/internal/environment-runtime/poseRidingPlaces.ts`, supporting both parent-relative and `absolute: true` carrier frames and invoking each link once. Earlier checks passed in `src/environment/AutoMovieGeometryEnvironment.test.ts` (`3/3` passed previously) and `environmentPublicRemediation.test.ts` (`12/12` passed previously).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and verified in `environmentPublicRemediation.test.ts` (`composed === 2000` on 2000-node chain) and `AutoMovieGeometryEnvironment.test.ts` (`composedCount === 2`, `absolute: true` child at `x = 6`): visits each node in `order` exactly once without re-traversing ancestors.
- Shape construction: Reviewed and inapplicable; rigid-frame tree composition.
- Spatial queries: Reviewed and inapplicable; linear traversal of topologically ordered nodes.
- Coupling: Reviewed and applied via single-pass forward frame propagation.
- Numerical decisions: Reviewed and verified; 2000-node chain reaches exact `position.x === 2000` within `1e-9`.
- Approximation: Reviewed and inapplicable; exact rigid-frame composition.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches; consumes the pre-ordered `IRidingPlaceNode[]` from `orderRidingPlaces` without re-sorting per instant (`AutoMovieGeometryEnvironment.test.ts` `3/3`, `environmentPublicRemediation.test.ts` `12/12`).

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IJoinedLinkState.portFrame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IJoinedLinkState.portFrame` is the instant-scoped world-frame lookup callback for occurrence portals and moving part ports consumed by `IPreparedJoinedEnvironmentLinks.at`, `routeAt`, and `joinEnvironmentLinks` (`#8813`). Earlier checks passed in `src/environment/AutoMovieGeometryEnvironment.test.ts` (`3/3` passed previously) and `prepareJoinedEnvironmentLinks.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and verified in `AutoMovieGeometryEnvironment.test.ts`: memoizes `portFrame(occurrence, port)` within a single instant in a local `frames` map and `routeAt` queries only links in the demanded weak component (`portFrameCalls === 2` for `bridge-ab`, skipping disconnected `island-hop`).
- Shape construction: Reviewed and inapplicable; callback interface.
- Spatial queries: Reviewed and inapplicable; callback interface.
- Coupling: Reviewed; separates static qualified route adjacency from instant-varying moving carrier port poses.
- Numerical decisions: Reviewed; missing (`undefined`) return cleanly triggers `"missing-port"` link refusal.
- Approximation: Reviewed and inapplicable; lookup callback.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Explicit request-scoped callback keeping Geometry stateless across instants with zero global, `WeakMap`, input-attached, or argument-passed caches, while per-instant local memoization avoids duplicate reads (`portFrameCalls === 2` in `AutoMovieGeometryEnvironment.test.ts` `3/3` passed previously).

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IJoinedLinkState.controlValue

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IJoinedLinkState.controlValue` is the optional instant-scoped scalar control lookup (such as door openness) consumed by joined environment links to gate controlled inter-space transitions (`#8813`). Earlier checks passed in `src/environment/AutoMovieGeometryEnvironment.test.ts` (`3/3` passed previously).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and verified in `AutoMovieGeometryEnvironment.test.ts`: memoizes control readings per instant in a local `controls` map and queries only links in demanded components (`controlCalls === 1`).
- Shape construction: Reviewed and inapplicable; callback interface.
- Spatial queries: Reviewed and inapplicable; callback interface.
- Coupling: Reviewed; decouples route link gating from kinematic control storage.
- Numerical decisions: Reviewed and verified; exact inclusive `[min, max]` comparison passes `gate = 1` and emits `"control"` refusal at `gate = 0`.
- Approximation: Reviewed and inapplicable; lookup callback.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Explicit instant-scoped callback with zero global, `WeakMap`, input-attached, or argument-passed caches (`controlCalls === 1` in `AutoMovieGeometryEnvironment.test.ts` `3/3` passed previously).

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IJoinedRouteAnswer.route

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IJoinedRouteAnswer.route` is the instant-scoped routing method returned by `IPreparedJoinedEnvironmentLinks.at` and `joinEnvironmentLinks`, delegating to `routeJoinedSpaces` over the instant's joined adjacency graph (`#8813`). Earlier checks passed in `src/environment/AutoMovieGeometryEnvironment.test.ts` (`3/3` passed previously), `prepareJoinedEnvironmentLinks.test.ts`, and `environmentLinks.test.ts` (earlier Geometry result `6354/6354`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and verified; queries the instant's already-evaluated joined graph without re-evaluating inter-space link frames or controls, reporting `edgesRead` for locality verification.
- Shape construction: Reviewed and inapplicable; graph shortest-path query.
- Spatial queries: Reviewed and verified (`routeJoinedSpaces.ts:26-78`, `environmentLinks.test.ts` `n = 64, 128` heap work controls): uses `createBinaryMinHeap` ordered by `(cost, ordinal)` (`O(E log V)`) and guards `from === to` on known portals (`#8981`).
- Coupling: Reviewed; separates instant link evaluation (`at`) from multiple portal-pair routes at that instant.
- Numerical decisions: Reviewed and verified across sub-ULP gap excesses (`prepareJoinedEnvironmentLinks.test.ts`) and missing-port parity (`environmentLinks.test.ts`).
- Approximation: Reviewed and inapplicable; exact graph shortest path.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses the instant's joined graph and static `baseOutgoing` adjacency across multiple `route(from, to)` calls at that instant with zero global, `WeakMap`, input-attached, or argument-passed caches (`AutoMovieGeometryEnvironment.test.ts` `3/3`, `prepareJoinedEnvironmentLinks.test.ts`).

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IPreparedJoinedEnvironmentLinks.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IPreparedJoinedEnvironmentLinks.at` evaluates all declared inter-space links at one instant without rebuilding static qualified portals or internal space adjacency (`#8813`), returning an `IJoinedRouteAnswer`. Earlier checks passed in `src/environment/AutoMovieGeometryEnvironment.test.ts` (`3/3` passed previously) and `prepareJoinedEnvironmentLinks.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and verified; reuses static `basePortals`, `baseLinks`, and `baseOutgoing` from `prepareJoinedEnvironmentLinks`, skips building weak-component `buckets` on full-instant calls, and memoizes `portFrame`/`controlValue` reads within the instant.
- Shape construction: Reviewed and inapplicable; dynamic inter-space link evaluation.
- Spatial queries: Reviewed; evaluates reach and optional `horizGap` directly per link, skipping `horizGap` when `body?.maxGap === undefined`.
- Coupling: Reviewed; separates static space preparation from per-instant moving-port link evaluation.
- Numerical decisions: Reviewed and verified across width/height/gap ULP thresholds (`prepareJoinedEnvironmentLinks.test.ts`) and `at` vs `routeAt` parity (`AutoMovieGeometryEnvironment.test.ts`).
- Approximation: Reviewed and inapplicable; exact instant link admission.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses static qualified space portals and internal links prepared once in `prepareJoinedEnvironmentLinks` across instants with zero global, `WeakMap`, input-attached, or argument-passed caches (`AutoMovieGeometryEnvironment.test.ts` `3/3` passed previously).

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IPreparedJoinedEnvironmentLinks.routeAt

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IPreparedJoinedEnvironmentLinks.routeAt` routes between two qualified portals at one instant while lazily building weak-component `buckets` once and evaluating only inter-space links in the demanded components (unless `includeGlobalRefusals` is `true`), avoiding unrelated link evaluations across large multi-space scenes (`#8813`). Earlier checks passed in `src/environment/AutoMovieGeometryEnvironment.test.ts` (`3/3` passed previously), `prepareJoinedEnvironmentLinks.test.ts`, and `environmentLinks.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and verified in `AutoMovieGeometryEnvironment.test.ts`: skips assembling full `graph`, lazily builds weak-component buckets once, evaluates only demanded component links (`portFrameCalls === 2`, `controlCalls === 1`, skipping disconnected `island-hop`), and guards `from === to` on `!includeGlobalRefusals && basePortalById.has(from)` (`#8981`).
- Shape construction: Reviewed and inapplicable; scoped instant route query.
- Spatial queries: Reviewed and verified (`routeJoinedSpaces` binary min-heap `O(E log V)`, `environmentLinks.test.ts` `n = 64, 128`).
- Coupling: Reviewed; combines component-filtered link evaluation and routing in one pass.
- Numerical decisions: Reviewed and verified; shares exact inclusive admission rules with `at` (`gate = 1` reachable, `gate = 0` `"control"` refusal).
- Approximation: Reviewed and inapplicable; exact component-scoped shortest path.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses static qualified adjacency and lazily-built component `buckets` stored inside the caller-owned `IPreparedJoinedEnvironmentLinks` instance across repeated `routeAt` calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`AutoMovieGeometryEnvironment.test.ts` `3/3` passed previously).

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareJoinedEnvironmentLinks

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing qualified portals, transformed internal space links, and static inter-space clearance descriptors once across separately declared space occurrences (`#8813`, `#8907`, `#8981`) in `src/internal/environment-runtime/prepareJoinedEnvironmentLinks.ts`. Earlier checks passed in `src/environment/AutoMovieGeometryEnvironment.test.ts` (`3/3` passed previously), `prepareJoinedEnvironmentLinks.test.ts`, and `environmentLinks.test.ts` (earlier Geometry result `6354/6354`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and verified; qualifies and transforms all static portals and internal links once at setup, filters internal refusals at preparation, defers weak-component `buckets` construction until first scoped `routeAt`, and evaluates only demanded component links (`portFrameCalls === 2`, `controlCalls === 1`).
- Shape construction: Reviewed and inapplicable; route-graph preparation.
- Spatial queries: Reviewed and verified (`environmentLinks.test.ts` `n = 64, 128` heap work controls and `prepareJoinedEnvironmentLinks.test.ts` ULP width/height/gap controls).
- Coupling: Reviewed; cleanly decouples static occurrence framing from instant-varying port/control evaluation.
- Numerical decisions: Reviewed and verified across sub-ULP width/height/gap thresholds (`prepareJoinedEnvironmentLinks.test.ts`) and gate edit/undo (`AutoMovieGeometryEnvironment.test.ts`).
- Approximation: Reviewed and inapplicable; exact graph preparation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with zero global, `WeakMap`, input-attached, or argument-passed caches in `prepareJoinedEnvironmentLinks.ts`; qualifies static portals/links once and reuses them across repeated `at` and `routeAt` instants with verified `portFrame`/`controlValue` scoping and gate edit/undo parity (`AutoMovieGeometryEnvironment.test.ts` `3/3` passed previously).

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.joinEnvironmentLinks

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns one-shot joining of separately declared space occurrence route graphs at one instant (`#8813`) in `src/internal/environment-runtime/joinEnvironmentLinks.ts` for callers evaluating a single instant without keeping a prepared handle. Earlier checks passed in `src/environment/AutoMovieGeometryEnvironment.test.ts` (`3/3` passed previously).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and verified in `AutoMovieGeometryEnvironment.test.ts`; evaluates one instant and wraps `routeJoinedSpaces`, matching `prepareJoinedEnvironmentLinks.at` and `routeAt` connector paths identically.
- Shape construction: Reviewed and inapplicable; route-graph joining.
- Spatial queries: Reviewed; shares link admission and binary-heap routing core with `prepareJoinedEnvironmentLinks`.
- Coupling: Reviewed; one-shot facade over `joinEnvironmentLinksInternal` and `routeJoinedSpacesInternal`.
- Numerical decisions: Reviewed; inherits exact inclusive binary64 limit rules.
- Approximation: Reviewed and inapplicable; exact instant graph join.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless one-shot call with zero global, `WeakMap`, input-attached, or argument-passed caches; previously verified exact connector parity with `prepareJoinedEnvironmentLinks` in `AutoMovieGeometryEnvironment.test.ts` (`3/3` passed previously).

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.resolveSpaceStations

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns resolving declared station `approach`, `use`, and `leave` sites and checking clear-area solid overlaps in one frame evaluation per station without moving any solid (`#8809`, `#8916`) in `src/internal/environment-runtime/resolveSpaceStations.ts`. Earlier checks passed in `src/environment/AutoMovieGeometryEnvironment.test.ts` (`3/3` passed previously), `environmentPublicRemediation.test.ts` (`12/12` passed previously), and Environments `21/21`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and verified; computes each station's frame once, skips `collisionIndex` construction when `solids` is empty, and checks clear areas only when `station.clearArea` is declared.
- Shape construction: Reviewed and inapplicable; static site placement and oriented clear-area overlap query.
- Spatial queries: Reviewed and verified in `environmentPublicRemediation.test.ts`: builds one `collisionIndex` over `solids` and runs 15-axis SAT `obbVsAabbOverlapDepth` so a solid in an empty 45-degree AABB corner reports zero overlap while a center intruder is caught.
- Coupling: Reviewed; evaluates static station sites and clearance findings cleanly with percent-escaped `stationPathKey`.
- Numerical decisions: Reviewed and verified in `environmentPublicRemediation.test.ts`: closed-form half-angle `yawQuaternionFromXZ` stays accurate within `1e-12` at `+/-Z` and `+/-1e-12` near `-Z`, and `NaN` focus emits a structured fault without corrupting station rotation.
- Approximation: Reviewed and inapplicable; exact station frame and OBB-vs-AABB penetration depth.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches in `resolveSpaceStations.ts`; builds `collisionIndex(solidList)` once per call when nonempty and evaluates each station frame once (`AutoMovieGeometryEnvironment.test.ts` `3/3`, `environmentPublicRemediation.test.ts` `12/12`).

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.reconcileTerrainBorders

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns reconciling declared terrain border seams across adjacent parcels using border-only samples and public-named path, stream, and water continuations (`#8816`) in `src/internal/environment-runtime/reconcileTerrainBorders.ts`. Earlier checks passed in `src/environment/AutoMovieGeometryEnvironment.test.ts` (`3/3` passed previously) and `environmentPublicRemediation.test.ts` (`12/12` passed previously).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and verified in `environmentPublicRemediation.test.ts`: never reads unreferenced parcels (`unusedRead === false`) and restricts seam reconciliation to declared parcel borders.
- Shape construction: Reviewed and verified; emits blended border height rules evaluating to `0.2` at the seam `x = 10` (`<= 1e-9`) while staying unchanged (`0.0` / `0.4`) outside `blendWidth = 2`.
- Spatial queries: Reviewed and verified; matches declared continuation crossings accurately (`lane` crosses at `z = 2`, not midpoint `z = 5`).
- Coupling: Reviewed; resolves border seams statically without full terrain rebuilding.
- Numerical decisions: Reviewed and verified (`remainingHeightDiff <= 1e-9`, `remainingSlopeDiff <= 1e-9`).
- Approximation: Reviewed; blends height and slope smoothly across caller `blendWidth`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches; skips unreferenced parcels completely (`unusedRead === false` in `environmentPublicRemediation.test.ts` `12/12` and `AutoMovieGeometryEnvironment.test.ts` `3/3`).

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.evaluateWallRelease

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns evaluating releasable wall pieces against openings and answering timed pre-release vs post-release static states for one wall without compiling sibling walls (`#8818`) in `src/internal/environment-runtime/evaluateWallRelease.ts`. Earlier checks passed in `src/environment/AutoMovieGeometryEnvironment.test.ts` (`3/3` passed previously) and `environmentPublicRemediation.test.ts` (`12/12` passed previously).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and verified; scoped strictly to one wall's releasable pieces and openings so sibling walls incur zero compilation work.
- Shape construction: Reviewed and verified in `environmentPublicRemediation.test.ts`: rotates frames/bounds/portals accurately under +90-degree wall rotation and rejects overlapping or out-of-wall releases with structured faults.
- Spatial queries: Reviewed; tests piece-opening intersections in wall coordinates once during wall evaluation.
- Coupling: Reviewed; separates static pre/post-release wall geometry from rigid-body fall simulation in Physics.
- Numerical decisions: Reviewed and verified (`drawnFaceAreaSquareMeters` `18 -> 14` across release instant `t = 2`, exact rotated world bounds within `1e-9`).
- Approximation: Reviewed and inapplicable; exact wall-piece geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches; `atInstant` reuses the exact prebuilt static shape object before release (`t0.pieceObstacles[0] === t1.pieceObstacles[0]` in `environmentPublicRemediation.test.ts` `12/12` and `AutoMovieGeometryEnvironment.test.ts` `3/3`).

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareOccurrenceIndex

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing a conservative shot-scoped world-bounds index over compiled placements backed directly by `collisionIndex` (`#8819`) in `src/internal/environment-runtime/prepareOccurrenceIndex.ts` for camera culling, lighting, and local obstacle lookup. Earlier checks passed in `src/environment/AutoMovieGeometryEnvironment.test.ts` (`3/3` passed previously) and `environmentPublicRemediation.test.ts` (`12/12` passed previously).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and verified in `environmentPublicRemediation.test.ts` and `AutoMovieGeometryEnvironment.test.ts`: builds one `collisionIndex` BVH over occurrence world bounds without unpacking part geometry, and short-circuits panoramic `null` passes with `0` BVH candidate reads (`reads === 0` across 16 occurrences).
- Shape construction: Reviewed and inapplicable; spatial bounds index.
- Spatial queries: Reviewed and verified; `queryVolume` prunes non-overlapping placements (`1` hit inside, `0` hits outside) and `selectForShot` returns identical order regardless of pass ordering.
- Coupling: Reviewed and applied via direct delegation to `collisionIndex`.
- Numerical decisions: Reviewed; inherits conservative AABB comparison semantics from `collisionIndex`.
- Approximation: Reviewed and inapplicable; conservative occurrence AABB enclosure.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with zero global, `WeakMap`, input-attached, or argument-passed caches in `prepareOccurrenceIndex.ts`; builds one `collisionIndex` BVH when bounded placements exist and reuses it across repeated `queryVolume` and `selectForShot` probes without rebuilding (`environmentPublicRemediation.test.ts` `12/12`, `AutoMovieGeometryEnvironment.test.ts` `3/3`).

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareWaterQuery

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry binds compiled bodies to regions for surface, wet line, depth, route and camera reads. `src/internal/environment-runtime/prepareWaterQuery.ts` reserves water IDs before admitting aliases. `stationPathKey` escapes percent signs and slashes within each literal segment. A declared ID therefore wins against another pool's path in either order, including level overrides. The same room identity must govern bounds and open portal findings. `src/internal/environment-runtime/prepareWaterQuery.test.ts` covers literal and nested names, ID collisions and a one metre discrepancy. The previous statement reported 17 selected passes on an earlier working tree. Those results do not cover the current implementation.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Each body needs its local frame and route cuts. Only bodies with waves request `prepareWaterWaves`. Portal validation needs just the two rest levels. No mass or fluid simulation contributes.
- Shape construction: Outlines and holes are read in their own frame. `waterRouteCuts` clips against the supplied region or outline without tessellating a second surface.
- Spatial queries: `collisionIndex` supplies bounded candidates. Unbounded water and tilted outlines outside rooms remain eligible in declaration order. The disjoint pool case compares one candidate with a full scan at 16 and 32 pools. Independent bounds and visit counts remain open.
- Coupling: `surfaceAt` checks horizontal membership before reading the level except when the level affects the local point. Portal comparisons concern the declared still water and do not evaluate a wave.
- Numerical decisions: `displacedWaterDepth` can expose an unresolved interval. `surfaceAt` sums bed depth and level displacement as fractions before rounding when the surface moves. The tangent and phase cancellation cases need a current result.
- Approximation: `prepareWaterWaves` prepares the declared spectrum. `waterWaveParity.test.ts` compares its reader with Physics across frame and level changes. The sampled comparison alone cannot certify the full displaced depth interval.

Run the public `src/environment/AutoMovieGeometryEnvironment.test.ts` water case, the named interval controls and the affected consumers together. No current result or independent review is available.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepareWaterRegions.ts` builds the room ID map at the first named body and the path map only after an ID miss. With two or more waters and open portals it also records each resolved body by room ID. `checkOpenRegionWaterLevels.ts` consumes those records in portal order without repeating resolution. The direct layout path prepares its own levels without spectra or spatial indexes. At most R path encodings serve R rooms, against 2R in two independent resolutions. Each wave body needs one spectrum across all probes. Compare changed and restored level overrides, samples, ordered faults and preparation counts with fresh queries. No current result establishes these bounds.

- satisfied: false

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareEnvironmentAir

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing region-bounded air medium and falling precipitation queries ending at walls and staying dry under cover (`#8831`) in `src/internal/environment-runtime/prepareEnvironmentAir.ts` for staging, audio, and render consumers. Earlier checks passed in `src/environment/AutoMovieGeometryEnvironment.test.ts` (`3/3` passed previously) and `environmentPublicRemediation.test.ts` (`12/12` passed previously).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and verified; prepares air regions and overhead cover indices once so per-point air and precipitation probes skip unrelated regions.
- Shape construction: Reviewed and inapplicable; medium and precipitation query.
- Spatial queries: Reviewed and verified in `environmentPublicRemediation.test.ts`: uses bounds/cover indexing to prune non-overlapping regions and handles points above `y = 2e6` cleanly without throwing.
- Coupling: Reviewed; evaluates static declared air media and precipitation occlusion without fluid dynamics simulation.
- Numerical decisions: Reviewed and verified in `environmentPublicRemediation.test.ts`: microscopic `2^-31 m` ray in `2^31 / m` medium gives exact `length = 2^-31` and `transmittance = exp(-1)` within `1e-12`, and non-transitive overlaps `A, B, C` yield order-independent winner `"B"` across permutations.
- Approximation: Reviewed and inapplicable; declared region medium lookup.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with zero global, `WeakMap`, input-attached, or argument-passed caches in `prepareEnvironmentAir.ts`; builds air-region and cover spatial indices once per preparation and reuses them across repeated probes (`environmentPublicRemediation.test.ts` `12/12`, `AutoMovieGeometryEnvironment.test.ts` `3/3`).

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareHollowedMatter

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns hollowing host ground or solid matter by named `#8812` regions (`#8838`, `#8899`) in `src/internal/environment-runtime/prepareHollowedMatter.ts` and `lowerHostOpenings.ts`, publishing stacked floor layers, walls and ceilings with separate roughness, mouth loops, and thickness findings without editing host declarations. Earlier checks passed in `src/environment/AutoMovieGeometryEnvironment.test.ts` (`3/3` passed previously), `environmentPublicRemediation.test.ts` (`12/12` passed previously), `prepareHollowedMatter.test.ts` (`17/17`), and earlier Geometry results (`6354/6354`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and verified; `lowerHostOpenings.ts:74,80` skips host indexing when no openings or hollows exist, detaches source opening arrays, and evaluates `separations` lazily (`lowerHostOpenings.ts:171-172`).
- Shape construction: Reviewed and verified; clips only the named slab's floor patch (`clipHostSupports`), preserves sibling storeys, and emits a roughness-cap fault when microscopic wavelengths exceed `MAX_ROUGH_SUBDIV` (`environmentPublicRemediation.test.ts`).
- Spatial queries: Reviewed and verified in `environmentPublicRemediation.test.ts`: per-layer 2D XZ triangle index keeps `floorAt` at `<= 8` triangle reads across `width = 20, 40` rough floors (`trianglesRead < triangles.length`).
- Coupling: Reviewed; publishes static hollowed matter shells, portals, and findings cleanly while keeping adjacent storey slabs independent solids.
- Numerical decisions: Reviewed and verified in `environmentPublicRemediation.test.ts`: skew edge-to-edge triangle separation measures exact `1.0 m` (`<= 1e-9`) when all vertices are `>= sqrt(5) m` apart, and flags `< 1.5 m` thickness cleanly.
- Approximation: Reviewed and inapplicable; exact polygonal and prism solid hollowing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with zero global, `WeakMap`, input-attached, or argument-passed caches in `prepareHollowedMatter.ts` and `lowerHostOpenings.ts`; prepares per-layer XZ triangle indices once (`<= 8` triangle reads across `width = 20, 40`) and reuses them across repeated `floorAt` probes (`environmentPublicRemediation.test.ts` `12/12`, `AutoMovieGeometryEnvironment.test.ts` `3/3`).

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.resolveCoupling

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`resolveCoupling` delegates to `src/internal/environment-runtime/resolveEnvironmentCoupling.ts` to validate counted sum factors (`count: true` positive safe integer) and lower declarative `IAutoMovieEnvironmentCoupling.IWindow` profiles (`halfWidth > 0`, `0 < plateau < 1`) into explicit numeric 4-row tables (`[-halfWidth, -halfWidth * plateau, halfWidth * plateau, halfWidth] -> [0, 1, 1, 0]`) while preserving direct tables and explicit numeric rows unchanged for `environmentCarrier.ts`, `environmentLayout.ts`, and Kinematics `bindCouplings.ts` without caller-specific rules. Earlier checks passed in `src/environment/AutoMovieGeometryEnvironment.test.ts` (`4/4` passed previously).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `src/internal/environment-runtime/resolveEnvironmentCoupling.ts`; returns direct tables and valid sums without window tables directly without reallocating (`passSum.value === explicitRows`, `passTable.value === directTable`, `okCount.value === validCounted`) and allocates only lowered 4-row tables for declared windows.
- Shape construction: Reviewed and inapplicable; lowers scalar piecewise-linear coupling rows.
- Spatial queries: Reviewed and inapplicable; O(terms) linear scan over declared coupling terms.
- Coupling: Reviewed and applied; validates `count: true` positive safe integer factors before any no-table shortcut and validates each term table independently, rejecting non-object/empty tables, dual `rows`+window definitions, `repeats` on windows, non-positive/non-finite `halfWidth`, and `plateau` outside `(0, 1)`.
- Numerical decisions: Reviewed and applied; checks `inner = halfWidth * plateau` satisfies `0 < inner < halfWidth` so binary64 underflow or rounding collapse onto `0` or `halfWidth` produces an explicit refusal instead of non-increasing table knots (`plateau: 1 - 1e-18` rejected in `AutoMovieGeometryEnvironment.test.ts`).
- Approximation: Reviewed and inapplicable; exact 4-knot piecewise-linear trapezoid lowering.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`src/internal/environment-runtime/resolveEnvironmentCoupling.ts`); `environmentCarrier.ts` and `environmentLayout.ts` each call `resolveEnvironmentCoupling` once per coupling to feed `IResolved` `builder.couplings` and carrier-local `track.couplings` without double lowering, and direct calls pass through already-resolved tables with zero allocation and exact edit/undo parity (`src/environment/AutoMovieGeometryEnvironment.test.ts` `4/4` passed previously).

- satisfied: true

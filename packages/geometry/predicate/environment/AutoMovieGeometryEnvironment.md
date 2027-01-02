# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IJoinedLinkState.portFrame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IJoinedLinkState.portFrame` declares the caller-supplied world frame lookup for one occurrence portal or moving part port at the queried instant, read by `src/internal/environment-runtime/prepareJoinedEnvironmentLinks.ts#prepareJoinedEnvironmentLinks` and `joinEnvironmentLinks` when evaluating inter-space links. It covers every admitted occurrence/portal pair and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the portal or moving-part frame at the requested instant is requested by link evaluation.
- Shape construction: No shape is constructed; the callback supplies a rigid transform for link endpoint placement.
- Spatial queries: Frames are looked up by occurrence and portal identifiers, not by spatial search.
- Coupling: Frame lookup is coupled to link endpoint qualification so reach, gap, sill and width checks use one instant's frames.
- Numerical decisions: Returned frames are used as binary64 transforms; missing frames trigger `missing-port` refusals.
- Approximation: No approximation is applied by the callback contract; frame accuracy is the caller's instant lookup.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

During one link evaluation, `prepareJoinedEnvironmentLinks` caches each portal frame by qualified id in a per-call map so repeated references reuse one lookup (`frames` map); no cross-request Geometry cache is retained.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IJoinedLinkState.controlValue

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IJoinedLinkState.controlValue` declares the caller-supplied scalar control value lookup for gated inter-space links, consumed by `src/internal/environment-runtime/prepareJoinedEnvironmentLinks.ts#prepareJoinedEnvironmentLinks`. It applies to every admitted control name and computes no geometry or mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the scalar control value for the named control is requested.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed; lookup is by control name.
- Coupling: Control values are coupled to each link's admitted `[min, max]` range so gated links open or refuse at the exact bounds.
- Numerical decisions: Control admission uses inclusive binary64 bounds with explicit refusal on undefined or out-of-range values.
- Approximation: No approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One evaluation calls the callback at most once per control name through a per-call `controls` map, avoiding duplicate reads within that instant; no hidden cache exists.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IJoinedRouteAnswer.route

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IJoinedRouteAnswer.route` declares routing between two qualified portals on an instant's joined graph, implemented in `src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareJoinedEnvironmentLinks` and `joinEnvironmentLinks` by delegating to `src/internal/environment-runtime/routeJoinedSpaces.ts#routeJoinedSpaces`. It applies to every admitted portal pair and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only route reachability, portal/connector lists, length, edges read and link refusals are produced.
- Shape construction: No shape is constructed; routing traverses the prepared route graph edges.
- Spatial queries: Route search explores qualified portals and links from prepared adjacency without re-indexing each call.
- Coupling: Qualified portal ids, instant refusals and graph edges are coupled so the route result follows only admitted active links.
- Numerical decisions: Route lengths use binary64 edge lengths and graph search; out-of-range lengths are refused as link refusals.
- Approximation: Routing is over the supplied graph edges and admissibility limits; no geometric approximation beyond those edges.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The joined answer carries a prepared graph whose static adjacency and qualified portals are reused across routes on that answer; no component links are evaluated unless demanded, and no hidden global cache exists.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.ILoadedDeckReader.ground

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`ILoadedDeckReader.ground` declares sampling a prepared deck ground surface at one world point, implemented by `AutoMovieGeometryEnvironment.prepareLoadedDeck` through `src/internal/environment-runtime/loadedDeckGround.ts#loadedDeckGround` and `environmentGround`. It serves every admitted deck point and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the ground height/motion point record or null at the query point is produced.
- Shape construction: The deck spine is converted once to walkable patches and ground shapes; queries do not rebuild deck geometry.
- Spatial queries: The prepared ground samples walkable patches at the point using patch bounds and height rules.
- Coupling: Deck nodes, width, depth and material are coupled during deck construction so ground patches match collision shapes.
- Numerical decisions: Patch heights and bounds use binary64 geometry from the settled deck spine; degenerate bays retain findings while usable bays remain.
- Approximation: The deck is represented by indexed walkable patches derived from the supplied spine; patches bound the deck's usable surface.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepareLoadedDeck` builds patches and shares one deck instance across `ground` and `route`; repeated ground queries reuse the prepared patch reader with no hidden cache.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.ILoadedDeckReader.route

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`ILoadedDeckReader.route` declares planning a route over the deck's prepared collision shapes plus optional obstacles, implemented by `AutoMovieGeometryEnvironment.prepareLoadedDeck` through `src/internal/route-plan/askRoute.ts#askRoute`. It handles every admitted route request and computes no volume, mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the planned route or structured route error is produced.
- Shape construction: Deck collision shapes are built during deck preparation and reused; optional obstacles are appended per request.
- Spatial queries: Route planning uses the deck's prepared collision shapes and the route planner's body limits, without re-indexing the deck per call.
- Coupling: Deck shapes, requested obstacles and body route limits are coupled in the scene passed to `askRoute`.
- Numerical decisions: Route checks use exact inclusive travel limits in binary64 through the route planner; length overflow is refused.
- Approximation: Routes follow the planner's support/manner model over supplied shapes; no extra geometric approximation is added.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared deck shapes are shared between `ground` and `route`; each route call prepares only its request obstacles and does not rebuild the deck, with no hidden global cache.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareLoadedDeck

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareLoadedDeck` builds walkable ground and route consumers from a neutral loaded deck spine (ordered 3D nodes, width, optional material/depth) without importing a physics solver, using `src/internal/environment-runtime/loadedDeckGround.ts#loadedDeckGround`, `environmentGround` and `askRoute`. It preserves usable bays alongside findings for degenerate bays and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the deck reader with shapes, ground and route closures plus ordered findings is produced.
- Shape construction: The deck spine is turned into usable bay patches and collision shapes once; degenerate bays keep findings instead of fabricating geometry.
- Spatial queries: `environmentGround` prepares the patch query once; `ground` samples patches and `route` plans over the deck shapes and optional obstacles.
- Coupling: Nodes, width, depth, material and computed content digest are coupled in deck construction so shapes and patches describe the same deck.
- Numerical decisions: Node placement, bay construction and ground heights use binary64 geometry; invalid/degenerate bays are reported as ordered findings.
- Approximation: Loaded deck geometry follows the supplied node spine with its stated width and depth; no solver/joint dynamics are approximated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The deck is built once per call and both returned closures reuse the deck shapes and prepared patch ground; no global or hidden cache is kept.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareLinkRouteGraph

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareLinkRouteGraph` delegates to `src/internal/environment-runtime/prepareLinkRouteGraph.ts#prepareLinkRouteGraph`, indexing portals and support-partitioned outgoing links once for a route graph so repeated `planLinkRoute` calls avoid re-indexing. It handles every admitted graph and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the prepared graph handle wrapping the supplied graph and index is produced.
- Shape construction: No shape is constructed; graph portals, links and section support partitions are indexed.
- Spatial queries: Portal and outgoing-link lookup maps are built for route search without geometric search.
- Coupling: Portal indexing and outgoing link lists are coupled so route expansion follows the graph's links.
- Numerical decisions: Indexing uses exact identifiers and declared support labels; no numeric tolerance is involved.
- Approximation: No approximation is introduced; indexing preserves the supplied graph.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The index is built once per call and retained in the returned prepared handle for reuse across `planLinkRoute` calls on the same graph; no hidden global cache exists.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.planLinkRoute

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`planLinkRoute` delegates to `src/internal/environment-runtime/planLinkRoute.ts#planLinkRoute`, routing a body through a compiled environment route graph by physical travel manners and section limits with optional caller-supplied site frames, fluid depth readings, link observer and prepared graph index. It serves every admitted route request and returns structured refusals for missing capabilities or limit failures; it computes no volume (except caller depth readings), mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only piecewise link routes with piece lengths/support/holds and link-route errors are produced.
- Shape construction: No shape is constructed; route segments follow supplied graph sections and support manner constraints.
- Spatial queries: Graph nodes/links are searched with strict manner-based admission using the prepared index when supplied; heuristic exploration opens links in deterministic order.
- Coupling: Body dimensions, manner supports, holds/site frames, fluid depth readings and section limits are coupled in edge admission so admissible pieces satisfy all physical constraints.
- Numerical decisions: Lengths and capacity checks use exact inclusive binary64 limits through the graph's predicates; overflowed path length yields length refusal, and fluid depth intervals are checked with certified bounds.
- Approximation: Routes lie on supplied graph links and their section geometry; fluid depth lookup may return certified intervals, which are treated conservatively by admission.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A supplied `prepared` handle is reused directly to skip re-indexing; without one, the call indexes the graph locally without caching across calls, and `onLinkOpened` observes inspected links. No global cache is used.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IPlanLinkRouteProps.resolveSite

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IPlanLinkRouteProps.resolveSite` declares the caller-supplied world position lookup for a placed part's contact site on `"holds"` sections, consumed by `src/internal/environment-runtime/planLinkRoute.ts#planLinkRoute`. It handles every admitted site reference and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the world point for one referenced contact site is requested.
- Shape construction: No shape is constructed; the route planner uses the returned site position for hold reach.
- Spatial queries: Site positions are queried per referenced hold site during route admission; no global search is performed by the contract.
- Coupling: Site references and hold reach distances are coupled when checking a route piece's holds.
- Numerical decisions: Returned points are binary64 metres; missing sites produce `missing-site` refusals.
- Approximation: No approximation is applied; caller-supplied site positions define hold endpoints.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The planner calls the resolver for the referenced sites of demanded sections and reuses its result during that edge trial; no cross-request cache is retained by Geometry.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IPlanLinkRouteProps.fluidDepth

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IPlanLinkRouteProps.fluidDepth` declares the caller-supplied fluid depth lookup returning a scalar, interval or null for a route section/link, consumed by `src/internal/environment-runtime/planLinkRoute.ts#planLinkRoute`. It covers every admitted route section and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the fluid depth reading for one section/link is requested during admission.
- Shape construction: No shape is constructed; the returned scalar or certified bounds feed depth capacity checks.
- Spatial queries: The lookup is by section/link identity rather than a global spatial query.
- Coupling: Depth reading, link section depth requirements and body depth limits are coupled in admission.
- Numerical decisions: Scalar depths and certified `[lower, upper]` intervals are compared inclusively against limits; open/unknown values cause refusals as defined by the planner.
- Approximation: Callers may supply certified interval bounds instead of a point sample, so admission remains conservative; no additional approximation is added.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The planner queries the callback only for sections it evaluates on the current route and keeps no persistent cache across calls; per-trial results are reused within that trial.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IPlanLinkRouteProps.onLinkOpened

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IPlanLinkRouteProps.onLinkOpened` declares an optional observer notified whenever strict search inspects a route link, consumed by `src/internal/environment-runtime/planLinkRoute.ts#planLinkRoute`. It observes every admitted link inspection and computes no geometry or mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The callback only receives notification of the inspected link; no result value is required.
- Shape construction: No shape is constructed.
- Spatial queries: Notification occurs during route graph search without altering link admission.
- Coupling: Notification is coupled to search inspection order so observers can account for opened links.
- Numerical decisions: No numerical decision is made by the observer contract.
- Approximation: No approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each inspected link triggers one notification during the call, and the observer holds no state in Geometry; no hidden cache is introduced.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.orderRidingPlaces

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`orderRidingPlaces` delegates to `src/internal/environment-runtime/orderRidingPlaces.ts#orderRidingPlaces`, ordering riding places parent-before-child and reporting dependency cycles while keeping outside places intact, mapping faults to error messages. It serves every admitted riding-place list and computes no geometry or mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the topological order, cycles and error messages are produced.
- Shape construction: No shape is constructed; declared parent ids form the dependency graph.
- Spatial queries: No spatial query is performed; ordering is purely graph-based.
- Coupling: Parent links, duplicate/missing references and cycle detection are coupled in one traversal so order and cycle reports agree.
- Numerical decisions: No numeric computation beyond exact identity comparison of place ids.
- Approximation: No approximation is used; cycles are reported and omitted from the order.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call traverses the supplied nodes once with transient maps and no retained cache; equal node lists produce the same order and errors.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.poseRidingPlaces

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`poseRidingPlaces` delegates to `src/internal/environment-runtime/poseRidingPlaces.ts#poseRidingPlaces` with the supplied order, frame callback and progress callback, composing world frames for an ordered riding-place tree at one instant and applying each link's frame once. It handles every admitted tree/callback and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the composed world frame per place and callback notifications are produced.
- Shape construction: No shape is constructed; frames compose from the declared order and callback results.
- Spatial queries: No spatial query is performed; frames compose parent-to-child by the ordered tree.
- Coupling: Parent world frames and each child's relative/absolute callback frames are coupled so composition applies each riding link exactly once.
- Numerical decisions: Frame composition uses binary64 rigid transforms; missing parents leave frames absent per the helper's rule.
- Approximation: No approximation; composition is the exact rigid-frame product for the instant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call composes from supplied order and callbacks once per place with request-local maps and no retained cache.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.measureRoomFacesVolume

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`measureRoomFacesVolume` delegates to `src/internal/environment-runtime/measureRoomAcoustics.ts#measureRoomAcoustics`, measuring enclosed volume and interior surface area from inward-facing room faces and open sides. It is an explicitly requested standalone volume query for every admitted face set; when open sides already prove not enclosed it skips triple-product volume accumulation and returns volume zero.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only enclosed verdict, cubic metres, square metres, faces and open sides are produced; volume is the explicit demand.
- Shape construction: No mesh is constructed; face polygons are integrated for area and, when closed, volume by divergence integration.
- Spatial queries: No spatial query is performed.
- Coupling: Open-side evidence and volume integration are coupled so open rooms report zero volume and skip volume accumulation.
- Numerical decisions: Face area/volume integrals use binary64 polygon/vector arithmetic; nonzero positive volume determines enclosure.
- Approximation: Polygonal face representation is exact for the supplied faces; no further approximation is introduced.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function reads supplied faces once per call with transient accumulators and no cache; open-sided rooms skip unneeded volume work.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IRoomLocator.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IRoomLocator.at` declares point-containment lookup returning a region's `spaceId` and `enclosed` flag, implemented by `src/internal/environment-runtime/prepareRoomLocator.ts#prepareRoomLocator`. It covers every admitted world point and computes no mass or inertia; volume integration is deferred until enclosure of a closed winner is needed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the containing region id and enclosure flag (or null) are produced.
- Shape construction: Region bounds and spatial index are prepared once; region containers are built lazily on first query.
- Spatial queries: A prepared BVH filters nearby region bounds, then `regionAtPoint` resolves containment with parent precedence.
- Coupling: Bounds, containment and parent precedence are coupled in one locator so results agree with `roomOfPoint`.
- Numerical decisions: Point tests use rounded bounds admission for boundary points and region face containment; open-sided regions report not enclosed without volume integration.
- Approximation: Region containment follows face/bounds geometry and boundary rounding; volume enclosure uses the integrated faces when demanded.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The locator is prepared once per call; repeated `at` probes reuse the BVH and each region's lazily prepared containment reader, and closed-region summaries are computed at most once and cached on the locator handle. No global cache exists.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IRoomLocator.measure

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IRoomLocator.measure` declares reading the precomputed acoustic summary (volume, surface area, faces, open sides) for a prepared region id, implemented by `src/internal/environment-runtime/prepareRoomLocator.ts#prepareRoomLocator`. It is an explicit volume query per region and returns null for unknown ids; it computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the region's frozen acoustic summary is produced.
- Shape construction: No shape is constructed; the region's faces and open sides are measured via `measureRoomAcoustics`.
- Spatial queries: Lookup is by region id in the prepared map without spatial search.
- Coupling: The summary computation is coupled to the locator's lazily known enclosure flag so `at` and `measure` agree.
- Numerical decisions: Area and volume use the shared binary64 polygon/divergence integration; open sides skip volume triple products.
- Approximation: The summary is exact for the supplied faces up to binary64 integration; no extra approximation is added.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The first `measure` for a region computes and freezes one summary and retains it on the locator handle; repeated measure calls reuse it with zero reintegration and no hidden global cache.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareRoomLocator

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareRoomLocator` delegates to `src/internal/environment-runtime/prepareRoomLocator.ts#prepareRoomLocator`, preparing room bounds, a spatial BVH and deferred room acoustics once for repeated containment and acoustic queries. It handles every admitted region list and callback; it does not compute masses or inertias, and defers volume integration until a closed region's enclosure or summary is demanded.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the locator handle is produced; volume/area are computed lazily only for queried closed regions or explicit `measure` calls.
- Shape construction: Region bounds and rounded spatial index are built once; containment readers are created on first use per region.
- Spatial queries: A BVH (`collisionIndex`) filters candidate regions by rounded bounds, then containment tests resolve the winning region.
- Coupling: Region bounds, mandatory open-side evidence, containment and acoustic summaries are coupled on the locator entry so `at` and `measure` share one enclosure decision.
- Numerical decisions: Bounds are outward-rounded for safe candidate pruning; containment and face integration use binary64 geometry; open sides short-circuit volume integration.
- Approximation: BVH bounds are conservative enclosures; containment uses rounded boundary admission, and face integration matches the face polygons.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The BVH, bounds and lazy readers are built once per locator handle and reused by all queries; each region's summary is computed at most once and frozen. No module-level cache is used, and `onRegionPrepared` reports preparation progress without caching outside the handle.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.applyChoices

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`applyChoices` delegates to `src/internal/environment-runtime/applyEnvironmentChoices.ts#applyEnvironmentChoices`, applying resolved choices to one environment layout by authored path, with empty path selecting root and absent layout leaving the declaration unchanged. It handles every admitted layout/choice list and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the chosen layout declaration and ordered findings are produced.
- Shape construction: No shape is constructed; declarations and chosen values are bound into the layout.
- Spatial queries: No spatial query is performed.
- Coupling: Choice paths, repeated member keys and layout definitions are coupled so choices bind the intended occurrence.
- Numerical decisions: Choice values and referenced quantities are validated by the environment binding rules; invalid paths/keys become findings.
- Approximation: No geometry or numeric approximation; layout data is applied as declared.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each application reads the supplied layout and choices with no input mutation beyond the returned result and no hidden cache.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.install

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`install` delegates to `src/internal/environment-runtime/installEnvironment.ts#installEnvironment`, registering the environment family in the owning compiler registry with optional registered content kinds and wave law for moving water. It serves every admitted registry configuration and computes no geometry until environment queries demand it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the installed environment query handlers are produced.
- Shape construction: No shape is constructed during installation; environment compilation occurs on demand through registered queries.
- Spatial queries: No spatial query is performed at installation.
- Coupling: Registry, content kinds and wave law are coupled in the installed handlers so water depth laws come from the stated law.
- Numerical decisions: No numeric computation happens during installation; query-time validation reports findings.
- Approximation: No approximation at installation; later layout queries follow environment assembly contracts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Registered environment operations live in the compiler session/registry owned by the caller; Geometry keeps no additional module cache across registries.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.evaluateSights

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`evaluateSights` delegates to `src/internal/environment-runtime/environmentSight.ts#environmentSight`, evaluating demanded visibility relations through portal-clipped openings and performing zero visibility work when demands are empty. It handles every admitted sight request and computes no volume, mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the visibility answers for demanded relations are produced.
- Shape construction: Walls, openings, endpoints and obstacles are prepared from the request only as needed by demanded relations.
- Spatial queries: Portal-clipped line-of-sight tests traverse prepared opening/wall partitions and obstacle bounds, reusing per-call caches by shape/obstacle identity.
- Coupling: Demands, portals, transparent parts and ground blockers are coupled so sight results reflect the declared openings and obstacles.
- Numerical decisions: Segment visibility uses exact interval/portal clipping in binary64 and flags uncertain obstructions as findings/unknowns rather than guessing.
- Approximation: Sight results follow the declared portal-clipping model; obstacle/portal proxies are the declared geometry, with uncertainty reported.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Within one request, obstacle preparations, reach cones, walls and ground queries are cached in request-local maps keyed by shape/obstacle/portal; no module-level cache is retained, and empty demand returns without preparation.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.checkBackdropDistance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`checkBackdropDistance` delegates to `src/internal/environment-runtime/environmentSight.ts#checkBackdropDistance`, checking a piecewise-linear camera path against a backdrop's minimum viewing distance using exact analytical segment-to-AABB distance intervals. It handles every admitted path/backdrop and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the distance-interval/check result for the path against the backdrop box is produced.
- Shape construction: No shape is constructed; the path segments and AABB are used directly.
- Spatial queries: Analytical closest-distance intervals on each camera segment against the AABB avoid sampling the segment.
- Coupling: Segment endpoints, camera near distance and backdrop bounds are coupled in the exact interval check.
- Numerical decisions: Segment-to-AABB distance uses binary64/outward-rounded interval arithmetic so verified clearances are conservative.
- Approximation: Analytical intervals are exact up to directed rounding; no path sampling approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The check is performed per call over the supplied path with no retained state or hidden cache.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.bindPartSpaceQuantities

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`bindPartSpaceQuantities` delegates to `src/internal/part-model/bindPartSpaceQuantities.ts#bindPartSpaceQuantities`, evaluating named space quantities (`draw`, `values`, `bindings`, `seed`) and binding expressions across layout, places, openings, ways and children idempotently. It covers every admitted space hierarchy and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the bound space declaration and ordered findings are produced.
- Shape construction: No geometry is constructed; expression-bound dimensions/references update declarations in one traversal.
- Spatial queries: No spatial query is performed.
- Coupling: Parent bindings/units, child declarations and referenced quantities are coupled so nested spaces see inherited values.
- Numerical decisions: Expression and unit binding use binary64 arithmetic and declared unit factors; missing or unit-invalid references become findings.
- Approximation: No approximation; declared expressions are evaluated as authored.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Evaluation is per call on the supplied space with options, idempotent on already-bound spaces and retaining no global cache.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.expandPartSpaceRepeat

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`expandPartSpaceRepeat` delegates to `src/internal/part-model/expandPartSpaceRepeat.ts#expandPartSpaceRepeat`, enumerating surviving ordered member keys of a repeated child space with F24 count validation and `floor(length/spacing)` sizing, supporting compact count/prefix mode. It handles every admitted repeat declaration and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only member keys, optional generated count/prefix and ordered findings are produced.
- Shape construction: No geometry is built; generated member names derive from declared patterns and repeat ordinals.
- Spatial queries: No spatial query is performed.
- Coupling: Count validation, spacing sizing and replacement refusals are coupled so surviving key order matches the repeated child indexing.
- Numerical decisions: Count/span sizing uses exact integer/floor arithmetic and rejects non-finite or unsafe counts through findings.
- Approximation: No approximation beyond the declared repeat sizing law.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call computes keys from the declaration per request with no cache; compact mode defers full enumeration until keys are requested.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.preparePlacementIterations

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`preparePlacementIterations` delegates to `src/internal/part-model/preparePlacementIterations.ts#preparePlacementIterations`, returning a reader that resolves repeat ordinals for occurrence paths in one space revision, optionally appending the root-to-child authored path. It applies to every admitted space hierarchy and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only repeat ordinals for resolved occurrence paths are produced.
- Shape construction: The space tree's repeat ordinals and keyed replacements are read once to prepare lookup; no geometry is constructed.
- Spatial queries: No spatial query is performed; resolution follows authored paths and repeat selections.
- Coupling: Child repeat selections and keyed replacement names are coupled in the path resolution so ordinal indexing matches occurrence naming.
- Numerical decisions: Ordinal comparisons use exact integer/string ordering of surviving keys; invalid keys resolve through the declaration's findings.
- Approximation: No approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Preparation reads the space hierarchy once and the returned closure reuses that snapshot across path queries; callers prepare a new reader after editing the space, and no hidden cache is kept.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareReplacementPaths

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareReplacementPaths` delegates to `src/internal/part-model/prepareReplacementPaths.ts#prepareReplacementPaths`, using `expandPartSpaceRepeat` to resolve staged placement paths against one immutable space revision or pass authored paths unchanged without a space/repeat selection. It handles every admitted placement and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the resolved occurrence path for a supplied placement is produced.
- Shape construction: No shape is constructed; the space revision and repeat expansion are captured once in the returned closure.
- Spatial queries: No spatial query is performed; paths resolve through authored staging placement keys.
- Coupling: Staging placement keys couple to space repeat ordinals through the expansion helper so paths name actual occurrences.
- Numerical decisions: Ordinal resolution uses exact integer/repeat rules from `expandPartSpaceRepeat`; missing space leaves the path unchanged.
- Approximation: No approximation; resolution follows authored paths.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The immutable space revision is prepared once per closure and reused across placement queries; editing the space requires new preparation, and no hidden global cache is used.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.replacementPath

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`replacementPath` delegates to `src/internal/part-model/resolveOccurrencePathForReplacement.ts#resolveOccurrencePathForReplacement` with `expandPartSpaceRepeat`, expanding a replacement's repeat ordinals into literal occurrence names for one placement. It serves every admitted placement/space and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the resolved literal occurrence path is produced.
- Shape construction: No shape is constructed; the placement path and repeat declarations are read directly.
- Spatial queries: No spatial query is performed.
- Coupling: Placement repeat selections and expanded space member keys are coupled so each ordinal maps to one literal key.
- Numerical decisions: Repeat ordinal expansion uses exact key indexing/floor sizing from `expandPartSpaceRepeat`.
- Approximation: No approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

This direct form expands per call without a retained closure; when a space is supplied its repeat keys are expanded in the call, and no hidden cache exists.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareJoinedEnvironmentLinks

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareJoinedEnvironmentLinks` delegates to `src/internal/environment-runtime/prepareJoinedEnvironmentLinks.ts#prepareJoinedEnvironmentLinks`, preparing qualified portals, internal links and static portal-component adjacency once for separately declared space occurrences, returning portal id lookup plus `graphAt`/`at`/`routeAt`. It handles every admitted space/link/body configuration and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the prepared handle with lookup and instant evaluation closures is produced.
- Shape construction: Each space occurrence's portals and links are frame-transformed once; internal link refusals are resolved during preparation.
- Spatial queries: Static graph adjacency is indexed once; per-instant planar/link edges are evaluated only for demanded components, and route queries traverse the prepared graph.
- Coupling: Qualified portal naming, endpoint frames, body limits, controls and link bounds are coupled so `at`/`graphAt`/`routeAt` share one qualification and admission law.
- Numerical decisions: Reach checks use exact inclusive binary64 with finite-grid fallback near limits; control, width, height, sill and gap checks admit equality and refuse positive excess.
- Approximation: Links are evaluated over declared portal/control endpoints and section limits; moving endpoints use the caller's instantaneous frame callback without interpolating motion internally.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Qualification, frame mapping and static component buckets are prepared once per call and reused by every instant/route query; scoped component buckets are built lazily on first scoped route, and frames/controls are cached per instant evaluation. No hidden global cache exists.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IPreparedJoinedEnvironmentLinks.portalId

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IPreparedJoinedEnvironmentLinks.portalId` declares resolving a literal declared occurrence/portal pair to its qualified portal id, including inactive moving endpoints, implemented by `src/internal/environment-runtime/prepareJoinedEnvironmentLinks.ts#prepareJoinedEnvironmentLinks` through its `pairs` map. It covers every declared pair and computes no geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the qualified portal id or undefined is returned.
- Shape construction: No shape is constructed.
- Spatial queries: Lookup is by occurrence and portal identifiers in the prepared pair table.
- Coupling: Portal naming and ambiguity escaping are coupled to the same qualification used by internal and inter-space links.
- Numerical decisions: No numerical decision is made.
- Approximation: No approximation; undeclared pairs return undefined.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The pair table is built once during preparation and reused by all lookups with no per-call rebuild or hidden cache.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IPreparedJoinedEnvironmentLinks.isAmbiguousPortalId

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IPreparedJoinedEnvironmentLinks.isAmbiguousPortalId` declares whether a legacy spelling names more than one pair in this preparation, implemented by `prepareJoinedEnvironmentLinks` in `src/internal/environment-runtime/prepareJoinedEnvironmentLinks.ts`. It applies to every admitted spelling and computes no geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the ambiguity boolean for the given spelling is returned.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: Ambiguity is coupled to the same escaped qualification used by `portalId`.
- Numerical decisions: No numerical decision is made.
- Approximation: No approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The ambiguity set is computed once during preparation and reused by every lookup; no hidden cache is added.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IPreparedJoinedEnvironmentLinks.graphAt

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IPreparedJoinedEnvironmentLinks.graphAt` declares reading the demanded qualified route graph between two portals at an instant without evaluating unrelated inter-space links, implemented by `src/internal/environment-runtime/prepareJoinedEnvironmentLinks.ts#prepareJoinedEnvironmentLinks`. It covers every admitted endpoint pair/state and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the joined graph components required by the requested endpoints are produced.
- Shape construction: Static base portals/links are mapped once; demanded dynamic links are built from the current instant frames.
- Spatial queries: Static component buckets prune unrelated inter-space entries; only demanded components' links are evaluated.
- Coupling: Endpoint component membership and instant link evaluation are coupled so the returned graph includes its active links and refusals.
- Numerical decisions: Dynamic links use the same exact reach/width/control checks as full `at`.
- Approximation: Graph follows declared links and callbacks; no extra approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Preparation's static adjacency and lazily built component buckets are reused across `graphAt` calls; only demanded dynamic portions are evaluated, with no hidden global cache.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IPreparedJoinedEnvironmentLinks.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IPreparedJoinedEnvironmentLinks.at` declares evaluating all declared inter-space links at one instant without rebuilding static space adjacency, implemented by `prepareJoinedEnvironmentLinks` in `src/internal/environment-runtime/prepareJoinedEnvironmentLinks.ts`. It returns the full joined graph, refusals and route closure for every admitted state and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the joined instant graph, refusals, route closure and any added portal links are produced.
- Shape construction: Static portals/links are prepared once; instant frames and dynamic links are computed for entries at that instant.
- Spatial queries: Route queries on the answer traverse the prepared joined graph only.
- Coupling: Frame lookups, controls and link limits are coupled into per-entry refusal or dynamic edge construction.
- Numerical decisions: The same exact inclusive thresholds and finite fallback checks decide reach/control/clearance; lengths use binary64.
- Approximation: Instant link geometry comes from portal frames at that instant; no time interpolation is hidden.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Static adjacency and qualification are reused from preparation; each `at` creates its own instant graph/refusal maps and caches frame/control lookups per entry within the call. No hidden global cache exists.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.IPreparedJoinedEnvironmentLinks.routeAt

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IPreparedJoinedEnvironmentLinks.routeAt` declares routing between two qualified portals at one instant, evaluating only demanded component links unless global refusals are requested, implemented by `prepareJoinedEnvironmentLinks` in `src/internal/environment-runtime/prepareJoinedEnvironmentLinks.ts`. It handles every admitted route request and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the route result or route refusal record for the requested endpoints is produced.
- Shape construction: Static adjacency is reused; only links in the endpoint components are evaluated for the instant.
- Spatial queries: The route search expands from the demanded graph using admissible links, skipping unrelated link components.
- Coupling: Component selection, endpoint qualification and refusal reporting are coupled so route result reflects the requested endpoints and optional global refusals.
- Numerical decisions: Reach/control/width/depth checks use the shared exact inclusive comparisons of the prepared link evaluator.
- Approximation: Routes lie on declared graph links validated at the supplied instant frames; no extra approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Repeated `routeAt` calls reuse the preparation's static graph and lazily built component buckets; per-instant evaluation caches frames/controls inside the call, with no hidden module cache.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.joinEnvironmentLinks

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`joinEnvironmentLinks` delegates to `src/internal/environment-runtime/joinEnvironmentLinks.ts#joinEnvironmentLinks`, joining route graphs of separately declared space occurrences at one instant and wrapping the joined result for O(local) route queries. It handles every admitted space/link/state input and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the joined graph, refusals and route closure are produced.
- Shape construction: Space portals/links are qualified and frame-mapped for the instant; no space geometry is rebuilt.
- Spatial queries: Prepared joined graph adjacency serves route queries; static adjacency is not re-indexed per route.
- Coupling: Instant state callbacks, link declarations and body limits are coupled in the joined graph and refusal report.
- Numerical decisions: Exact inclusive reach/control/clearance checks match the prepared implementation; lengths use binary64.
- Approximation: Joined links follow declared endpoints at the supplied instant; no hidden interpolation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call prepares the instant joined graph once (delegating to `prepareJoinedEnvironmentLinks` for that instant) and returns reusable route queries over it; no cross-call hidden cache is added.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.resolveSpaceStations

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`resolveSpaceStations` delegates to `src/internal/environment-runtime/resolveSpaceStations.ts#resolveSpaceStations`, resolving declared station approach/use/leave sites and clear-area solid overlaps in one frame evaluation per station without moving solids. It serves every admitted station/space request and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only resolved station frames/sites and overlap depth findings are produced.
- Shape construction: Station site frames derive from declared anchors; clear-area bounds and solid overlaps query existing compiled solids.
- Spatial queries: Stations evaluate site frames and test solids against their clear-area boxes once per station without global search beyond those overlaps.
- Coupling: Station anchors, facing/focus definitions and clear-area geometry are coupled into one resolved station record.
- Numerical decisions: Frames use binary64 rigid transforms; overlap depths come from solid-vs-box measurements with reported depth.
- Approximation: Clear-area overlap measures declared solids against the stated box; no additional shape approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The resolution evaluates each station's sites once per call and reuses the supplied compiled parts/spaces without retaining a global cache.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.reconcileTerrainBorders

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`reconcileTerrainBorders` delegates to `src/internal/environment-runtime/reconcileTerrainBorders.ts#reconcileTerrainBorders`, reconciling declared terrain border seams across adjacent parcels using border-only samples and public-named path/stream/water continuations. It handles every admitted terrain border declaration and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only reconciled border seams and ordered findings/results are produced.
- Shape construction: Border seams sample terrain height only along shared parcel borders and align continuation paths/streams to declared names.
- Spatial queries: Only adjacent borders are sampled at border points; interior terrain is not resampled.
- Coupling: Adjacent parcel height rules and named continuations are coupled so reconciled edges share endpoints/heights.
- Numerical decisions: Border heights compare binaries with the terrain reconciliation tolerance; unmatched continuations are reported.
- Approximation: Border reconciliation is limited to border samples as specified; seam differences inside parcels are not fitted.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call evaluates only the declared border seams and reuses parcel terrain rules without hidden caching across calls.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.evaluateWallRelease

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`evaluateWallRelease` delegates to `src/internal/environment-runtime/evaluateWallRelease.ts#evaluateWallRelease`, evaluating releasable wall pieces against openings and answering timed pre-release and post-release state for one wall without compiling sibling walls. It handles every admitted wall request and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the wall pieces' release states/timing answers are produced.
- Shape construction: Only the requested wall's solid pieces and openings are evaluated; sibling walls are not compiled.
- Spatial queries: Piece-vs-opening contact/clearance is evaluated on the single wall's geometry.
- Coupling: Opening control states, piece admissibility and time rows are coupled so pre- and post-release states correspond to the same wall configuration.
- Numerical decisions: Contact and timing comparisons use binary64 geometry/rules with reported findings for invalid states.
- Approximation: Wall release follows the declared rigid piece/opening geometry; no additional motion simulation is added.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call evaluates only the requested wall's pieces and openings without compiling unrelated walls or retaining caches.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareOccurrenceIndex

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareOccurrenceIndex` delegates to `src/internal/environment-runtime/prepareOccurrenceIndex.ts#prepareOccurrenceIndex`, preparing the conservative shot-scoped occurrence bounds index over compiled placements backed by `collisionIndex`. It serves every admitted placement list and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the occurrence bounds index/query reader is produced.
- Shape construction: Occurrence bounds derive from existing compiled placements and shapes; no new geometry is built.
- Spatial queries: Queries use the prepared conservative bounding structure with outward-rounded bounds to prune occurrence lookups.
- Coupling: Placement bounds and occurrence ids are coupled in the index so queries return the same occurrence ordinals as compiled placements.
- Numerical decisions: Bounds are conservatively rounded outward for safe pruning; coordinates use binary64.
- Approximation: The index uses enclosing occurrence bounds, so candidate sets are conservative rather than exact shapes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

All bounds are built once per call from the supplied placements and returned for reuse; no hidden module cache exists.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareWaterQuery

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareWaterQuery` delegates to `src/internal/environment-runtime/prepareWaterQuery.ts#prepareWaterQuery`, preparing water surface, wet-line, wade-depth, flow and underwater camera medium queries once per water body with the caller's wave law asked at first read. It serves every admitted water body and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the prepared water query readers for surfaces, wet lines, depths, flow and medium are produced on demand.
- Shape construction: Water surface geometry/rules are prepared from the declared body; wave sampling uses the stated law.
- Spatial queries: Depth/wet-line queries sample the prepared surface and bed geometry at requested world points, with regions/query bounds prepared once.
- Coupling: Water body definition, bed/ground rules and the caller's wave law are coupled so surface heights and depths agree across query kinds.
- Numerical decisions: Surface time evaluation uses the wave law at the requested time; depths and medium thresholds use binary64 water-level arithmetic.
- Approximation: Wave surfaces follow the supplied law; ground/bed surfaces follow their declared rules, with no extra geometric fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The water body's surface, bed and bound preparation is built once at preparation and reused across subsequent queries; the wave law is requested only when needed, and no global cache exists.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareEnvironmentAir

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareEnvironmentAir` delegates to `src/internal/environment-runtime/prepareEnvironmentAir.ts#prepareEnvironmentAir`, preparing region-bounded air medium and falling precipitation queries ending at walls and keeping rain out under cover. It serves every admitted air/region request and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the prepared region-bounded air medium and precipitation query closures are produced.
- Shape construction: Region volumes, openings and cover geometry are prepared once from the declared environment without constructing unrelated environment geometry.
- Spatial queries: Air medium and precipitation queries test points/segments against the prepared region bounds, walls and covers.
- Coupling: Region boundaries, cover/open-sky classification and precipitation stopping at walls are coupled in one query preparation.
- Numerical decisions: Wall/cover intersections use binary64 geometry with exact segment-interval clipping; uncovered regions follow the declared sky.
- Approximation: Precipitation is limited to the prepared region/wall model; no fluid simulation beyond the stated medium/precipitation query is introduced.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The region and cover query structures are built once per call and reused across queries; no hidden global cache exists.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.prepareHollowedMatter

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareHollowedMatter` delegates to `src/internal/environment-runtime/prepareHollowedMatter.ts#prepareHollowedMatter`, hollowing host ground or solids by named regions and publishing stacked floor layers, walls/ceilings with roughness, mouth loops and thickness checks. It handles every admitted host/region declaration and computes thickness/clearances but no body mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only hollowed host matter surfaces, stacked layers, mouths and thickness findings are produced.
- Shape construction: Host solids are cut by region footprints/levels into floor/wall/ceiling faces with mouth loops; thickness checks compare resulting separations.
- Spatial queries: Cuts operate in host/region frames against the host's declared surfaces and region shapes.
- Coupling: Region levels, openings/mouths, wall roughness and host matter are coupled in one hollowed result so layers and mouths align.
- Numerical decisions: Planar cuts and thickness comparisons use binary64 geometry predicates; thin or invalid matter reports findings.
- Approximation: Curved host surfaces use their existing mesh/primitive representation; hollowing follows the declared region shapes without extra fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The hollowed matter and its layers are computed once per call from the supplied host and regions, with no hidden global cache.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.resolveCoupling

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`resolveCoupling` delegates to `src/internal/environment-runtime/resolveEnvironmentCoupling.ts#resolveEnvironmentCoupling`, validating and lowering declarative `IWindow` profiles into explicit numeric rows while preserving numeric tables unchanged. It serves every admitted coupling declaration and computes no geometry or mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the resolved numeric coupling rows/result and findings are produced.
- Shape construction: No shape is constructed; declarative window profiles are converted to row tables.
- Spatial queries: No spatial query is performed.
- Coupling: Window profile parameters and declared row tables are coupled in the resolved output convention.
- Numerical decisions: Profile evaluation uses binary64 arithmetic over the declared profile law; invalid profiles produce findings instead of silent coercion.
- Approximation: Declarative profiles are lowered to explicit rows at the coupling's defined resolution; existing numeric rows are preserved exactly.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The resolution reads the supplied coupling per call without retaining a cache; already numeric tables are returned without recomputation.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.roomOfPoint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`roomOfPoint` delegates to `src/internal/environment-runtime/roomOfPoint.ts#roomOfPoint`, resolving which compiled room or enclosed region contains a world-space point in one direct AABB-filtered pass with inner `inside` precedence and declaration-order tie break. It handles every admitted region list/point and computes no mass or inertia; open-sided or non-containing regions skip volume integration.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the containing room id and enclosed flag or null are produced.
- Shape construction: No shape is constructed; only bounds and faces of candidate regions are read.
- Spatial queries: Region bounds filter candidates directly before containment tests, building parent info only when needed.
- Coupling: Bounds filtering, region containment and inner/declaration tie precedence are coupled so resolution matches `prepareRoomLocator.at` on the same data.
- Numerical decisions: Point-in-bounds uses binary64 inclusive filtering; containment uses prepared region-face tests; enclosure checks volume only for the final hit.
- Approximation: Region tests follow the supplied face/bounds definitions with no hidden simplification.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The direct call builds no transient BVH and integrates volume only for the winning closed region; it retains no state or hidden cache across calls.

- satisfied: true

# src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment.routeJoinedSpaces

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`routeJoinedSpaces` delegates to `src/internal/environment-runtime/routeJoinedSpaces.ts#routeJoinedSpaces`, routing through a prepared joined graph including active inter-space links. It handles every admitted joined-route request and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the joined route result (reachability, portals, connectors, length, edges read, refusals) is produced.
- Shape construction: No shape is constructed; routing walks the supplied joined graph edges.
- Spatial queries: Route search explores portal/connector adjacency of the joined graph without rebuilding graph indexing.
- Coupling: Qualified endpoints, active inter-space links and link refusals are coupled into the returned path/refusal record.
- Numerical decisions: Edge lengths add in binary64 with overflow handled as a refusal; admission uses exact inclusive link checks already resolved in the joined graph.
- Approximation: Route paths follow the joined graph's links; no additional geometric approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared joined graph supplied in the request is reused directly for routing; no adjacency is rebuilt per route and no hidden cache exists.

- satisfied: true

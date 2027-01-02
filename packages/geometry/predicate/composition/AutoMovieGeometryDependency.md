# src/composition/AutoMovieGeometryDependency.ts#AutoMovieGeometryDependency.capture

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`capture` forwards `input` and optional `prior` to `src/internal/dependency/captureDependencyInputs.ts#captureDependencyInputs`, returning an immutable snapshot of plain records, arrays and scalar values while preserving unchanged branches. It is a shared composition utility in Geometry, imports only `@automovie/interface` plus internal helpers, and performs no animation, volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests a detached immutable capture; only the supplied tree is walked and no geometric properties are computed.
- Shape construction: Inapplicable; no geometry is built.
- Spatial queries: Inapplicable; the tree walk follows enumerable own string keys of the input.
- Coupling: Each branch is coupled with its `prior` counterpart so unchanged branches retain identity and key-order changes produce a changed record as specified by the implementation.
- Numerical decisions: Equality checks operate on leaf binary64 scalars and record/array structure; no approximate arithmetic is introduced.
- Approximation: No approximation; prior branches are reused only when structurally equal, otherwise a fresh snapshot is produced.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
`capture` deliberately reuses unchanged prior branches via `prior` passed by the consumer; it keeps no global or hidden cache and stores no state between calls. The prior reuse is an explicit argument-driven paste, so invalidation follows input changes without retained module state.
- satisfied: true

# src/composition/AutoMovieGeometryDependency.ts#AutoMovieGeometryDependency.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepare` forwards prerequisite rows and priority to `src/internal/dependency/prepareDependencyPlan.ts#prepareDependencyPlan`, which snapshots rows, validates references, orders slots and exposes demand/change queries. It owns the shared dependency-plan preparation in Geometry and performs no volume, mass or inertia calculations.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller needs a validated dependency plan for the declared prerequisite graph; invalid rows, holes, accessors and cycles are reported without invoking getters.
- Shape construction: Inapplicable; the plan builds graph data only, using `visitDependencyEntries.ts` to inspect descriptors.
- Spatial queries: Inapplicable; graph traversal uses Kahn topological ordering in `orderDependencySlots.ts` priced in `O(E + V)` for FIFO or `O(E + V log V)` for declaration priority.
- Coupling: The cycle grouping and reverse index are built from the same verified prerequisite rows; `reachDependencySlots.ts` prunes queries to reached slots and preserves declared order.
- Numerical decisions: All slot tests are integer range checks (`Number.isInteger`, bounds); accessors are detected as missing findings rather than invoked, and finding order follows row/SCC rules.
- Approximation: No approximation; every validation and ordering decision is exact over the declared arrays.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned plan owns prepared demand/change queries that reuse `inputs`/`consumers`; the reverse index is built lazily once per plan and invalidated only by discarding the plan. No module-level cache or hidden global state is used (`src/internal/dependency/prepareDependencyPlan.ts#prepareDependencyPlan`).
- satisfied: true

# src/composition/AutoMovieGeometryDependency.ts#AutoMovieGeometryDependency.couple

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`couple` forwards prerequisite rows to `src/internal/dependency/coupleDependencies.ts#coupleDependencies`, returning each slot's strongly connected component least ordinal. It owns shared cycle coupling in Geometry and does not compute volume, mass or inertia.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the component labels are requested; the graph's vertices and declared edges are traversed once for SCC grouping.
- Shape construction: Inapplicable; no geometric shape is built.
- Spatial queries: Inapplicable; graph traversal replaces spatial search.
- Coupling: Mutual dependencies are coupled into single SCC labels so callers can solve them together; slots outside cycles map to themselves.
- Numerical decisions: Slot identifiers are integer indices validated by the caller's preprocessing; comparisons are exact integer operations.
- Approximation: No approximation; component labels are exact graph results.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; the graph representation is built from the passed rows for one call, with no retained or global cache.
- satisfied: true

# src/composition/AutoMovieGeometryDependency.ts#AutoMovieGeometryDependency.group

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`group` forwards slot count and undirected links to `src/internal/disjoint-set/labelDisjointSet.ts#labelDisjointSet`, which builds a disjoint-set forest and returns the least slot of each component. It owns the shared grouping operation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one component label per slot; links are joined and each slot is resolved once.
- Shape construction: Inapplicable; no shape is built.
- Spatial queries: Inapplicable; disjoint-set operations replace spatial queries, with path-halving lookup (`findDisjointSet.ts`).
- Coupling: Each link's two roots are joined with the smaller root retained as parent, coupling order-independence to the result.
- Numerical decisions: All operations are exact integer indices; the final map uses `findDisjointSet` on every slot.
- Approximation: No approximation; grouping is exact.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; the `parent` array is created in `createDisjointSet.ts` and discarded after mapping, with no global cache or cross-call reuse.
- satisfied: true

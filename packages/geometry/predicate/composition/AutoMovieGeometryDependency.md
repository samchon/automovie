# src/composition/AutoMovieGeometryDependency.ts#AutoMovieGeometryDependency.capture

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns capturing plain measurement trees (`capture`) into frozen snapshots with structural sharing against a prior capture while preserving `-0`, missing fields, explicit `undefined`, and array holes in `src/internal/dependency/captureDependencyInputs.ts` without caller-specific rules.

The inputs are plain data and, if there is one, the capture made before an edit. The result is a frozen copy in which every unchanged branch is the same object as before. One comparison of references then tells whether a result that read the branch is still valid. It stands beside the dependency plan, which orders such results. Any plain data is admitted, and no field name has a meaning. The captures are kept by whoever asks, so storage stays outside Geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: `captureDependencyInputs.ts` returns the frozen tree. It returns the prior branch itself where nothing changed, so a consumer tests one reference.
- Shape construction: Inapplicable to plain data.
- Spatial queries: Inapplicable to a tree walk.
- Coupling: One recursive pass reads each entry once and captures and compares it together.
- Numerical decisions: `Object.is` decides equality, so `-0` differs from `0` and NaN equals NaN. A branch is kept only if its keys, their order, the length of its array and all values are equal. The order counts because a consumer can enumerate the keys. A `__proto__` key is set as data. A value that is not plain is refused.
- Approximation: Inapplicable to an exact comparison.

The capture cases have not run on this revision. No case changes only the order of the keys.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The caller supplies the prior capture, and `captureDependencyInputs.ts` holds no other state. A prior branch is read only if it is frozen, so an outside edit cannot make a stale branch look unchanged. An edit replaces the changed branch and those above it, and its siblings keep their references. An undo gives equal values, whose branches are new because only the last capture is compared. The caller's input is never changed or frozen.

The reuse case has not run on this revision.

- satisfied: true

# src/composition/AutoMovieGeometryDependency.ts#AutoMovieGeometryDependency.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing reusable deterministic topological demand (`select`) and impact (`affected`) dependency plans with `"declaration"` and `"fifo"` priorities and cycle/reference diagnostics in `src/internal/dependency/prepareDependencyPlan.ts` without caller-specific rules. Kinematics orders moments with it in `packages/kinematics/src/internal/moment-times/orderMoments.ts` and lags in `packages/kinematics/src/internal/motion-addition/orderLags.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `prepareDependencyPlan.ts`; skips topological ranking and reverse-graph construction during `prepare` when declaration-priority inputs contain only backward references, building `consumers` lazily on first `affected` query and inspecting `<= 7` descriptors across a `100,000,000`-slot sparse Proxy (`AutoMovieGeometryDependency.test.ts:154`).
- Shape construction: Reviewed and inapplicable; dependency graph preparation.
- Spatial queries: Reviewed and inapplicable; graph reachability and ordering.
- Coupling: Reviewed and applied; detects cycles across all strongly connected components upfront with iterative explicit-stack traversals (verified at depth 20,000 without recursion overflow) and never publishes partial orders on refusal.
- Numerical decisions: Reviewed and applied; validates non-negative integer indices without activating accessors (`Object.getOwnPropertyDescriptor`) and agrees with exhaustive permutation/reachability oracles across all 512 3-slot graphs (`AutoMovieGeometryDependency.test.ts`).
- Approximation: Reviewed and inapplicable; exact deterministic topological and reachability orders.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls; snapshots caller rows once during `prepare`, builds the reverse adjacency table lazily at most once per plan (`consumers`), and reuses it across subsequent `select` and `affected` probes without rebuilding even after caller rows are mutated (`AutoMovieGeometryDependency.test.ts`). Builds no spatial, loft, winding, or skin index, and firsthand source audit of `prepareDependencyPlan.ts` and its helpers confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/composition/AutoMovieGeometryDependency.ts#AutoMovieGeometryDependency.couple

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns labeling strongly connected components by their least slot ordinal in `src/internal/dependency/coupleDependencies.ts` via `src/internal/dependency/labelDenseDependencyCycles.ts` so coupled equation or constraint blocks are solved together without caller-specific rules. Kinematics finds the rings of its moments with it in `packages/kinematics/src/internal/moment-times/orderMoments.ts` and `settleBlock.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `src/internal/dependency/labelDenseDependencyCycles.ts` and `src/internal/dependency/coupleDependencies.ts`: dense `0..count-1` inputs write component labels directly into a flat array without allocating a `Map<number, number>`.
- Shape construction: Reviewed and inapplicable; directed-graph SCC labeling.
- Spatial queries: Reviewed and inapplicable; graph algorithm.
- Coupling: Reviewed and applied via iterative two-pass Kosaraju SCC (`labelDependencyCycles.ts`) with explicit stacks.
- Numerical decisions: Inapplicable to whole slot numbers.
- Approximation: Inapplicable. Two slots share a label exactly when each requires the other, directly or through others, and the label is the least slot of the component.

`coupleDependencies.ts` builds the reversed edges in one pass, and the two walks visit each slot and edge once. The cases for this partition have not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests (`AutoMovieGeometryDependency.test.ts`). Direct `O(V + E)` SCC pass builds no spatial, loft, winding, or skin index, and firsthand source audit of `coupleDependencies.ts` and `labelDenseDependencyCycles.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/composition/AutoMovieGeometryDependency.ts#AutoMovieGeometryDependency.group

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns partitioning slots into least-indexed undirected connected components in `src/composition/AutoMovieGeometryDependency.ts` via `src/internal/disjoint-set/labelDisjointSet.ts` regardless of link order or direction and without caller-specific rules. Kinematics separates independent problems with it, for example in `packages/kinematics/src/internal/least-work/chooseSpans.ts`, `mass-leading/moveMasses.ts` and `moment-times/joinMoments.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `labelDisjointSet.ts`; allocates one `parent` array of length `size` and performs in-place union-find with path compression.
- Shape construction: Reviewed and inapplicable; undirected connected-component partition.
- Spatial queries: Reviewed and inapplicable; disjoint-set union.
- Coupling: Reviewed and applied via least-root union (`parent[Math.max(first, second)] = Math.min(first, second)`) and path compression (`findDisjointSet`).
- Numerical decisions: Reviewed and inapplicable; discrete slot ordinals verified for link-order invariance in `AutoMovieGeometryDependency.test.ts`.
- Approximation: Reviewed and inapplicable; exact connected-component partition.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests (`AutoMovieGeometryDependency.test.ts`). Direct union-find pass builds no spatial, loft, winding, or skin index, and firsthand source audit of `labelDisjointSet.ts`, `createDisjointSet.ts`, and `findDisjointSet.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

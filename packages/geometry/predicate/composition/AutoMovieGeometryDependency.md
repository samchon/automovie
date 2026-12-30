# src/composition/AutoMovieGeometryDependency.ts#AutoMovieGeometryDependency.capture

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns capturing plain measurement trees (`capture`) into frozen snapshots with structural sharing against a prior capture while preserving `-0`, missing fields, explicit `undefined`, and array holes in `src/composition/AutoMovieGeometryDependency.ts` without caller-specific rules. Earlier checks passed on nested records, sparse arrays, detached edits, `-0`, and non-plain `Map`/`Date` refusals in `src/composition/AutoMovieGeometryDependency.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `AutoMovieGeometryDependency.ts:95-116`; recursively freezes changed branches and returns the exact `prior` reference for unchanged subtrees without re-allocating downstream snapshots.
- Shape construction: Reviewed and inapplicable; plain-data snapshot capture.
- Spatial queries: Reviewed and inapplicable; tree traversal.
- Coupling: Reviewed and applied in a single recursive pass comparing `Object.hasOwn` and `Object.is` against frozen `prior` while defending `__proto__` via `Object.defineProperty(..., { enumerable: true })`.
- Numerical decisions: Reviewed and applied; uses `Object.is` so `-0` and `+0` are distinguished cleanly, previously verified in `AutoMovieGeometryDependency.test.ts`.
- Approximation: Reviewed and inapplicable; exact value and shape equality.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests; preserves unchanged frozen subtrees by reference identity (`second.rows === first.rows`) with zero mutation of caller inputs (`AutoMovieGeometryDependency.test.ts`). Builds no spatial, loft, winding, or skin index, and firsthand source audit of `AutoMovieGeometryDependency.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches (`Object.defineProperty` on line 112 sets only an ordinary enumerable `__proto__` data key).

- satisfied: true

# src/composition/AutoMovieGeometryDependency.ts#AutoMovieGeometryDependency.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing reusable deterministic topological demand (`select`) and impact (`affected`) dependency plans with `"declaration"` and `"fifo"` priorities and cycle/reference diagnostics in `src/internal/dependency/prepareDependencyPlan.ts` without caller-specific rules. Earlier checks passed on exhaustive 512 three-slot graphs, 20,000-slot chains, sparse 100M-slot arrays, diamonds, FIFO queues, getter non-activation, and caller mutation isolation in `src/composition/AutoMovieGeometryDependency.test.ts`.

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

Geometry owns labeling strongly connected components by their least slot ordinal in `src/composition/AutoMovieGeometryDependency.ts` via `src/internal/dependency/labelDependencyCycles.ts` so coupled equation or constraint blocks are solved together without caller-specific rules. Earlier checks passed on empty graphs, DAGs, disjoint cycles, self-loops, one-way bridges, and merged cycles in `src/composition/AutoMovieGeometryDependency.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `src/internal/dependency/labelDependencyCycles.ts` (`labelDenseDependencyCycles`) and `src/composition/AutoMovieGeometryDependency.ts`: dense `0..count-1` inputs write component labels directly into a flat array without allocating a `Map<number, number>`.
- Shape construction: Reviewed and inapplicable; directed-graph SCC labeling.
- Spatial queries: Reviewed and inapplicable; graph algorithm.
- Coupling: Reviewed and applied via iterative two-pass Kosaraju SCC (`labelDependencyCycles.ts`) with explicit stacks.
- Numerical decisions: Reviewed and inapplicable; discrete slot indices previously verified across unrelated cycle topologies in `AutoMovieGeometryDependency.test.ts` and `labelDependencyCycles.test.ts` (earlier checks).
- Approximation: Reviewed and inapplicable; exact SCC partition.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests (`AutoMovieGeometryDependency.test.ts`). Direct `O(V + E)` SCC pass builds no spatial, loft, winding, or skin index, and firsthand source audit of `AutoMovieGeometryDependency.ts` and `labelDependencyCycles.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/composition/AutoMovieGeometryDependency.ts#AutoMovieGeometryDependency.group

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns partitioning slots into least-indexed undirected connected components in `src/composition/AutoMovieGeometryDependency.ts` via `src/internal/disjoint-set/labelDisjointSet.ts` regardless of link order or direction and without caller-specific rules. Earlier checks passed on empty, isolated, repeated, forward, and reversed link sequences in `src/composition/AutoMovieGeometryDependency.test.ts`.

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

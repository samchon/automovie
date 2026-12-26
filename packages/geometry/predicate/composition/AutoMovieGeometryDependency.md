# src/composition/AutoMovieGeometryDependency.ts#AutoMovieGeometryDependency.capture

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`capture`, `captureValue`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `capture` (src/composition/AutoMovieGeometryDependency.ts:23) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`capture`, `captureValue`) was read in full. Method: a structural copy and comparison of plain data. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/composition/AutoMovieGeometryDependency.test.ts across plain nested objects, sparse arrays, `-0`/`0` scalar identity, missing vs explicit `undefined` fields, structural sharing across detached edits, and `TypeError` refusal of non-plain class instances (`Map`, `Date`).

- satisfied: true

# src/composition/AutoMovieGeometryDependency.ts#AutoMovieGeometryDependency.couple

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`couple`, `labelDependencyCycles`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `couple` (src/composition/AutoMovieGeometryDependency.ts:62) is decided solely by the supplied prerequisite graph.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`couple`, `labelDependencyCycles`) was read in full. Method: Kosaraju's two-pass iterative depth-first strongly connected components algorithm (`src/internal/dependency/labelDependencyCycles.ts`, citing Sharir 1981 DOI `10.1016/0898-1221(81)90008-0`), labeling each SCC by its least slot ordinal. It holds no constant beyond 0 to 1 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/composition/AutoMovieGeometryDependency.test.ts across empty graphs, acyclic DAGs, self-loops, disjoint multi-node cycles, duplicate edges, one-way bridges and merged components.

- satisfied: true

# src/composition/AutoMovieGeometryDependency.ts#AutoMovieGeometryDependency.group

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`group`, `labelDisjointSet`, `createDisjointSet`, `findDisjointSet`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `group` (src/composition/AutoMovieGeometryDependency.ts:85) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`group`, `labelDisjointSet`, `createDisjointSet`, `findDisjointSet`) was read in full. Method: union-find with path halving; `labelDisjointSet` cites MuJoCo's `dsuMerge` for the joining. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/composition/AutoMovieGeometryDependency.test.ts across empty sets, isolated singletons, chains, repeated and reversed links and order-independent least-slot component labeling.

- satisfied: true

# src/composition/AutoMovieGeometryDependency.ts#AutoMovieGeometryDependency.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepare`, `prepareDependencyPlan`, `visitDependencyEntries`, `dependencyReferenceError`, `dependencyCycleErrors`, `dependencyCycleError`, `labelDependencyCycles`, `orderDependencySlots`, `reachDependencySlots`, `createBinaryMinHeap`, `pushBinaryMinHeap`, `popBinaryMinHeap`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepare` (src/composition/AutoMovieGeometryDependency.ts:46) is decided solely by the prerequisite graph and priority mode.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepare`, `prepareDependencyPlan`, `visitDependencyEntries`, `dependencyReferenceError`, `dependencyCycleErrors`, `dependencyCycleError`, `labelDependencyCycles`, `orderDependencySlots`, `reachDependencySlots`, `createBinaryMinHeap`, `pushBinaryMinHeap`, `popBinaryMinHeap`) was read in full. Method: Kahn's topological sort (`src/internal/dependency/orderDependencySlots.ts`, citing Kahn 1962 DOI `10.1145/368996.369025`) with a binary min-heap for declaration priority or FIFO queue for release priority, plus Kosaraju's SCC decomposition (`src/internal/dependency/labelDependencyCycles.ts`, citing Sharir 1981 DOI `10.1016/0898-1221(81)90008-0`) for cycle witnesses. It holds no constant beyond 0 to 2 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/composition/AutoMovieGeometryDependency.test.ts across empty graphs, ordered diamonds, declaration vs FIFO priority, all 512 three-slot graphs against permutation/reachability oracles, 20,000-slot deep chains, and structured `value: null` refusals for out-of-range slots, sparse holes, live accessors and cycles.

- satisfied: true

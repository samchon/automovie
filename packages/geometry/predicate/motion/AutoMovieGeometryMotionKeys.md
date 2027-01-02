# src/motion/AutoMovieGeometryMotionKeys.ts#AutoMovieGeometryMotionKeys.describe

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`describe` returns the source text of `chooseMotionKeys` from `src/internal/motion-keys/chooseMotionKeys.ts`, naming the stored key-selection choice for diagnostics. It accepts no input and derives no geometry or physical property.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the program text of the choosing function is returned.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: The returned text is the exact function object used by selection, so description cannot drift from the algorithm.
- Numerical decisions: No numeric decision is made.
- Approximation: No approximation is used; the exact source text is returned.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation reads a function's source representation and keeps no cache or prepared structure.

- satisfied: true

# src/motion/AutoMovieGeometryMotionKeys.ts#AutoMovieGeometryMotionKeys.select

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`select` forwards poses, solver, miss metric, tolerance, optional signals and optional bound to `src/internal/motion-keys/selectMotionKeys.ts#selectMotionKeys`, asking `chooseMotionKeys` only for poses needed to place keys. The driver is generic over any value type and covers both guided and proved key selection without computing volume, mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the key list for values that straight interpolation between keys cannot represent within tolerance is produced.
- Shape construction: No shape is constructed; poses and signals are consumed as flat arrays.
- Spatial queries: No spatial query is performed.
- Coupling: The `bound` callback couples the certificate decision to the value solver, and `signals` couple hidden events to interior solves; the driver evaluates solve only when the choosing state machine asks.
- Numerical decisions: The caller's `tolerance` drives the stopping decision; certified keys require the supplied bound to prove lines, while uncertified keys remain allowed.
- Approximation: Interpolation error is judged by the caller's `miss`; bounds guide refinement only, and unproved intervals are still represented by keys and evaluated by `read`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call builds only the key array from the chosen poses; no global cache or hidden preparation is kept, and each `solve` result is passed directly into the state machine.

- satisfied: true

# src/motion/AutoMovieGeometryMotionKeys.ts#AutoMovieGeometryMotionKeys.solve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`solve` forwards all arguments to `src/internal/motion-keys/solveMotionKeys.ts#solveMotionKeys`, driving the same key-choice state machine asynchronously with multiple solve lanes and reporting keys through `found` in immutable order. The operation is generic over value types and computes no geometric shape or physical property.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the ordered keys chosen under the supplied metric and tolerance are emitted.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: `needed` couples background solves to the next pose request; `found` publishes a key only once nothing can change it, preserving the order used by `read`.
- Numerical decisions: Tolerance and optional bounds use the same decision rules as `select`; refinement stops at solved poses or proved gaps as documented.
- Approximation: Uncertified lines remain represented by keys and are resolved exactly by the law during `read`; `solve` does not claim unproved bounds.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The asynchronous run keeps its queue only for that invocation; it caches no results between calls and emits fresh keys in order.

- satisfied: true

# src/motion/AutoMovieGeometryMotionKeys.ts#AutoMovieGeometryMotionKeys.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`read` forwards the key list, pose, blend and solve law to `src/internal/motion-keys/readMotionKeys.ts#readMotionKeys`, returning a blend on certified lines or evaluating the law directly when a line is unproved, outside the domain or async is required. It applies the same evaluation to any value type and computes no mass property.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the value at the requested pose is returned, by blending keys or solving.
- Shape construction: No shape is constructed.
- Spatial queries: Key lookup is an ordered search over the supplied key list.
- Coupling: The caller's `blend` and `solve` laws are coupled to the stored certificates: a certificate only skips solving on its own incoming line, and every key is retained in order.
- Numerical decisions: Within a certified interval the blend uses the caller's fraction; outside the domain or on an unproved line the exact law is evaluated once.
- Approximation: Certified intervals rely on the proof recorded at selection; unproved intervals avoid interpolation error by delegating to the generating law.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function reads the caller's key array without mutating or caching it; preparation stored in keys is reused directly and no hidden table is built.

- satisfied: true

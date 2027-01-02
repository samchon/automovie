# src/geometry/curve/AutoMovieGeometryCurveAssembly64.ts#AutoMovieGeometryCurveAssembly64.generate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`generate` forwards assembly props to `src/internal/curve/engineCurveAssembly64/generate.ts#generate`, resolving local rigid frames, publishing named boundaries in edge order and running each region factory. It owns shared curve-region assembly in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one assembled context/regions/publication-token result; only the declared frames, edges and factories are processed.
- Shape construction: Boundary ownership is coupled to region construction: each factory receives resolved frames and upstream boundary values, and its outputs are published for downstream edges; invalid graphs/publication failures throw without partial results.
- Spatial queries: Inapplicable; graph/assembly ordering only.
- Coupling: The graph is ordered from declared edges and resolved frames through `AutoMovieGeometryCurveParentContext`; bounded authentication avoids permissive boundary sharing.
- Numerical decisions: Hierarchy transforms rely on the parent-context admission of finite binary64 frames; no iterative numerical approximation is introduced in `generate.ts`.
- Approximation: No approximation; assembly composes exact authored frames and boundary fields.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The resolved `AutoMovieGeometryCurveParentContext` is constructed once per generation and reused by all region factories; publication tokens are retained in the returned maps. No global or hidden cache exists; side effects belong to caller callbacks.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveAssembly64.ts#AutoMovieGeometryCurveAssembly64.IFactory.construct

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IFactory.construct` is the caller-supplied region callback contract consumed by `src/internal/curve/engineCurveAssembly64/generate.ts#generate`; each call receives the resolved `AutoMovieGeometryCurveParentContext` and upstream boundaries and returns the region result. The contract delegates construction to the declared factory owner and requires no volume, mass or inertia calculation unless the caller's region requests it.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the region's concrete result is requested from the factory; `generate.ts` invokes one `construct` per declared region.
- Shape construction: The contract does not itself construct geometry; it passes the resolved context and upstream boundary map so the factory builds only its declared region.
- Spatial queries: Inapplicable; no spatial query is performed by the contract.
- Coupling: `construct` is coupled to the assembly's topological order: upstream boundaries are published before the factory call, and returned boundaries are published afterward.
- Numerical decisions: No numerical arithmetic exists in the contract; the context's frame admission and boundary freezing govern the inputs.
- Approximation: No approximation; the factory result is returned unmodified into the assembly map.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The context and upstream map are assembled once per `generate` call and passed to each factory; no hidden cache belongs to the interface. Reuse of context frames and boundary objects is explicit through `AutoMovieGeometryCurveParentContext`.
- satisfied: true

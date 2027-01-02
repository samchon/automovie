# src/geometry/curve/AutoMovieGeometryPeriodicCubic.ts#AutoMovieGeometryPeriodicCubic.create

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`create` forwards controls to `src/internal/periodic-cubic/createPeriodicCubic.ts#createPeriodicCubic`, which copies controls, solves the cyclic `1,4,1` curvatures with the two-pass Unser inverse filter and returns the `IPrepared` value reader and outward range. It owns shared periodic cubic construction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one prepared reader/range for the controls; preparation runs one `O(m)` forward and one backward pass over `m` controls.
- Shape construction: The cyclic tridiagonal system is solved directly rather than iteratively, and slopes/curvatures are derived once from the stated equations; overflow of solve or reading terms throws before exposing a broken reader.
- Spatial queries: Inapplicable; no spatial search or mesh construction.
- Coupling: The two recursion passes are coupled through the wrap term (`come/(1-power)`), solving all cyclic rows simultaneously; slopes and curvatures are shared by both returned readers.
- Numerical decisions: Binary64 Unser recursion with root `sqrt(3)-2`, explicit overflow bound (`overflowsBinary64(160*extent*max(1,h)/(h*h))`) and outward interval helpers for the range. `range` encloses the computed reader, not an exact solution.
- Approximation: Range ends are outward enclosures that need not be extrema, as stated; value reads evaluate the computed spline directly without approximate fitting.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned prepared value owns copied `values`, `M` and `slopes` arrays, computed once; `at` and `range` reuse them without rebuilding. `range` memoizes its frozen enclosure inside the closure on first success; no global or input-attached cache exists.
- satisfied: true

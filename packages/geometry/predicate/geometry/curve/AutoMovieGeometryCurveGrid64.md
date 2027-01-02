# src/geometry/curve/AutoMovieGeometryCurveGrid64.ts#AutoMovieGeometryCurveGrid64.tessellate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`tessellate` forwards the curve-grid input to `src/internal/curve/engineCurveGrid64.ts` (`tessellate.ts`), which samples paths at every station and guide boundary and subdivides parameter steps to a bound derived from cubic control nets. It owns shared curve-grid tessellation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests tessellated grid geometry or refusal; work is bounded by path/span subdivision driven by `resolutionMm`, with chart admission rejecting too-short charts.
- Shape construction: Each parameter step is refined from the cubic control-net bound so one step moves a surface point by at most `resolutionMm`; the implementation documents that this bounds step movement, not mesh-to-surface distance.
- Spatial queries: Inapplicable; the grid produces an indexed mesh rather than pruning a spatial tree.
- Coupling: Path slopes, boundary partials and chart admission are coupled to tessellation resolution; unrepresentable slopes/partials refuse the chart instead of producing malformed output.
- Numerical decisions: Binary64 control-net bounds in `engineCurveGrid64/tessellate.ts`; work budget and refusal are surfaced as `IAutoMovieResult`.
- Approximation: Step-size bound is explicitly on sampling step movement rather than Hausdorff distance to the surface; the caller retains field approximation, and refused charts/budgets are reported rather than hidden.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; boundary/path samples and mesh buffers are built for that request and returned without retained global or hidden caches.
- satisfied: true

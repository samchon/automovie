# src/geometry/curve/AutoMovieGeometryCurveGrid64.ts#AutoMovieGeometryCurveGrid64.tessellate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Stations, one cubic path per station, a spacing, guides and a vertex budget give a mesh, its boundary jets and its construction lines. [tessellate](../../../src/internal/curve/engineCurveGrid64/tessellate.ts) reads nothing else. Its two layouts, open and periodic, follow from the declared period, and no rule names a shape. A chart, width, slope or path partial that binary64 cannot hold and an exceeded budget return a refusal with the input path.

Lofting a surface through sections and measuring its boundary is shape construction. Both layouts serve requests that share nothing but the paths. An open grid spans separate sections, as in Recovery, where [reconstructRecoveryOpenRun](../../../../recovery/src/internal/artifact-reconstruction/reconstructRecoveryOpenRun.ts) draws every open run of saved sections and records a refusal with the run. A grid with a stated period closes from its last section to its first and repeats no row. The spacing comes from the control differences, and the face test from the exact sign of an area.

The [internal cases](../../../src/internal/curve/engineCurveGrid64/tessellate.test.ts) measure a flat strip and a quarter cylinder in several frames and sizes against their exact surfaces. They also check the spacing on uneven phases, a periodic grid that fits its budget exactly, the refused widths, slopes and partials, faces of vanishing area and the number of cuts. The public cases cover other frames, unequal span counts and an edit with its undo. The cited cases passed locally.

`src/geometry/curve/AutoMovieGeometryCurveWave28.test.ts#verifies CurveGrid64.tessellate and LocalHermiteField64.prepare across scales, axes and refusals`

`src/geometry/curve/AutoMovieGeometryCurveWave28.test.ts#verifies monotonic span grouping, ruled stencil skip, translation invariance, and edit/undo parity`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. For an inner path span only the first and last rows need station partials on an open grid. A periodic grid needs only the first row. Each station interval is differentiated once per path span for all its edge rows. A grid whose stations and span boundaries alone exceed the budget is refused before any interpolation, and the path steps are charged after each span. No mass is built.
- Shape construction: Applied. [partition](../../../src/internal/curve/engineCurveMath64/partition.ts) divides each span of a path at the common knots. A span that holds m common spans takes m − 1 cuts, where restricting it to each of them takes 2(m − 1). The 16 controls of a surface piece are converted to metres once, so no vertex or partial is converted. A path span reduces each of its R rows to one cubic, which takes 4R cubic readings of a triple. Every sample then takes one more. With U samples over S spans that is R(4S + U) triple readings, and reading the bicubic surface afresh at every vertex takes 5RU. The first is smaller once a span holds more than one sample on average. A path's construction line is the mesh row of its own station. It costs no evaluation, where evaluating P paths again takes PU readings. The line also lies on the mesh exactly.
- Spatial queries: Applied. Spans, station samples and phases advance in chart order by one cursor each, so S common spans over P paths take PS steps instead of a search per sample. Nothing is pruned by distance.
- Coupling: Applied. Slopes are explicit PCHIP formulas over shared widths, so nothing is solved. A periodic grid computes one slope per station and closes with its last width, where repeated rows would triple the work.
- Numerical decisions: Applied. [hasTriangleArea](../../../src/internal/triangle-geometry/hasTriangleArea.ts) decides from the exact sign of the projected corners whether a face has an area. It reads at most three signs per face and stops at the first one that is not zero. The rounded cross product can vanish over a real face or remain over three points of a line. An edge or product outside binary64 omits the face and counts it.
- Approximation: Applied. A cubic moves at most three times its largest control difference per unit of its parameter. Dividing each span and interval by that bound keeps neighbouring samples within the resolution, apart from rounding. Every surface point therefore lies within one resolution of a corner of its cell. The bound limits spacing, and the public contract promises no smaller distance. For controls up to M and u = 2^-53, dividing a path span into m pieces adds at most (m − 1)(15 + 12m)Mu, the conversion to metres about 2Mu and each of the two readings 15Mu to first order. Both pieces beside a cut hold the same seam. The spacing is measured in millimetres before the conversion. A construction line now carries the error of its mesh row instead of the 15Mu of a separate reading.

Two [straight strip cases](../../../src/internal/curve/engineCurveGrid64/tessellate.test.ts) failed before repair and passed afterwards. At width 2^1023, multiplication by the second step index overflowed and the grid omitted a row. For an overflowing numerator the sampler now multiplies the width by the fraction of the interval, restoring all four rows at 1 mm spacing. At width 2^-1074, [the Hermite builder](../../../src/internal/bernstein-polynomials/prepareBernsteinHermiteGrid.ts) now multiplies before dividing by three. Both ends of the second strip recovered their rate of 0.003 × 2^1000 metres per station unit within 10^-12 relative error.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call builds the common partition, the widths, the slopes and each interpolated net once. The nets give the spacing bound and then the samples. Rows, guide lines, path lines and boundaries read the same evaluated positions. The local buffers end with the call, so an edit or its undo is calculated like a new request. Recovery calls the function once per run and takes the mesh, the edges and the lines from that one result.

The boundary of a periodic grid's last station is a copy of its first one, so nothing is evaluated for it.

- satisfied: true

# src/motion/AutoMovieGeometrySpatialPath.ts#AutoMovieGeometrySpatialPath.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` measures a declared path and carries its upper side along it, without time or speed. `packages/film/src/internal/camera/rail.ts` reads it for a camera rail. Inside Geometry the same `src/internal/spatial-path/spatialPathTable.ts` serves `environment-runtime/carrierCourse.ts` for carriers and `model-form/readCourse.ts` for swept forms. A path is its points, tilts and joins, so a dolly, a chain and a handrail are the same kind of input.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. An open path computes no closing side. A span in one plane is recognized once and measures no twist.
- Shape construction: Reviewed and applied. The spans are centripetal cubics, or straight chords. `src/internal/spatial-path/arcParameters.ts` cuts them no finer than their bend requires, and a straight span has one cell.
- Spatial queries: Reviewed and inapplicable. The search over arc length belongs to the reader.
- Coupling: Reviewed and applied. The heading follows the cubic directly, the upper side from cell to cell, and the closing turn is spread by arc length once the whole way is known. None needs a simultaneous solve.
- Numerical decisions: Reviewed and applied. A repeated point adds no way. A path that turns back on itself keeps its upper side. A sum of lengths that no longer grows, or that exceeds binary64, gives `null`. The test for one plane asks for an exact zero, so rounding can only cost work and never drop a twist.
- Approximation: Reviewed and applied. A chord stays within the deviation d of its curve, so all chords together are shorter than a path of total turning T by at most d T / 3. The shortest turn over a cell of length L misses the side without twist by κ²τL³/12 on a helix of curvature κ and torsion τ. `src/internal/spatial-path/cellTwist.ts` measures that miss by the double reflection of Wang, Jüttler, Zheng and Liu (2008), whose own error is κ²τ³L⁵/720, in steps that turn by a quarter of a radian at most. A helix of ten centimetres radius loses less than 5e-7 rad in each cell of the default deviation, so half a degree would take over 17,000 cells.

Both orders were derived by hand from the series of the frame, and no dense integration has confirmed them. `src/motion/AutoMovieGeometrySpatialPath.test.ts#a reflection-symmetric closed 3D banked loop keeps zero holonomy twist on its level boarding span` states one closed path. It has not run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call builds one table, and every later read uses it. For C cells and Q reads the table costs C steps once, where a direct reader would repeat them Q times. The heading at the end of a cell is reused as the start of the next. The table copies the declared points, so an edit needs a new call and leaves the old reader as it was. An undo gives the first table again, because nothing else is read. `rail.ts` prepares its path once for all seconds.

- satisfied: true

# src/motion/AutoMovieGeometrySpatialPath.ts#AutoMovieGeometrySpatialPath.arcParameters

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`arcParameters` cuts one cubic span into chords that stay within a stated deviation. `src/internal/spatial-path/spatialPathTable.ts` uses it for every path of Film, of carriers and of swept forms, and passes the deviation that the path declares. It knows neither the path around the span nor its use.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The parameters alone are returned. Points, lengths and frames stay with the table.
- Shape construction: Reviewed and applied. The second derivative of a cubic is linear, so its length is convex and greatest at an end of each part. A step h with greatest second derivative M leaves the curve by at most M h² / 8. Marching from the end that bends more never needs a trial. The control cuts the span evenly for its greatest bend, and its count is a stated ceiling of the march.
- Spatial queries: Reviewed and inapplicable. The parameter is one number.
- Coupling: Reviewed and applied. Each step follows directly from the bend at its start.
- Numerical decisions: Reviewed and applied. Coefficients near the ceiling of binary64 are divided by 16 together with the deviation. A step that no longer moves the parameter falls back to the even cut, and a count that no array can hold gives `null`.
- Approximation: Reviewed and applied. The bound is conservative for the place. It does not bound the turn of the heading, which `cellTwist.ts` measures for the upper side.

`src/motion/AutoMovieGeometrySpatialPath.test.ts#the chords of a span follow its curve within a millimetre, and a straight span has one` samples the deviation. It has not run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The table calls the function once for each span and holds the cells, so later reads cut no span again. The function keeps nothing between calls. Only the coefficients of the span and the deviation enter, so a change of tilt or of a distant point leaves the same cut.

- satisfied: true

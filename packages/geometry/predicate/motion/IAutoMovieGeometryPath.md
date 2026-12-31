# src/motion/IAutoMovieGeometryPath.ts#IAutoMovieGeometryPath.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`at` answers where a prepared path lies at an arc length and how its frame stands there. `src/internal/spatial-path/spatialFrame.ts` reads the table that `AutoMovieGeometrySpatialPath.prepare` built. `packages/film/src/internal/camera/rail.ts` supplies the distance from its own timing, so the reader knows no clock. Swept forms and carriers read the same frame.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Place and rotation come together, and the camera rail needs both.
- Shape construction: Reviewed and applied. The place is read from the cubic and not from its chord, so it lies on the curve.
- Spatial queries: Reviewed and applied. A bisection over C cells takes at most ⌈log2 C⌉ steps, where a scan takes up to C. A distance outside the path is held at its end, and a closed path wraps its last place to its first.
- Coupling: Reviewed and applied. The heading, the carried side, the bank and the closing turn are read one after another, and the twist of the cell is added in proportion to the way inside it.
- Numerical decisions: Reviewed and applied. The end of a cell reads its last parameter itself, so two neighbouring cells meet at one place. At a corner the reader leaves the path unless it is asked for the approach.
- Approximation: Reviewed and applied. Within a cell the arc length is taken as even in the parameter, which moves a place along the curve by no more than the deviation d. With the chords a place is off by at most d (1 + T / 3) for a total turning T. The default of a millimetre therefore holds half a percent on a nearly straight path from 20 centimetres on and on a full loop from about 62 centimetres on. A smaller path states its own deviation. The twist inside a cell is off by at most two fifths of the cell's twist, which is 0.02 degrees on a helix of ten centimetres radius.

These bounds were derived by hand. `src/motion/AutoMovieGeometrySpatialPath.test.ts#a path that turns back on itself keeps its upper side, smooth or straight, open or closed` states the kept side. It has not run on these sources, and no case compares a helix with an independently integrated frame.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A read changes nothing in the table and builds no cell, so reads agree in every order. The result is a new record that the caller may keep. After an edit of the declared path the old reader keeps its answers and a new one follows the edit and its undo.

- satisfied: true

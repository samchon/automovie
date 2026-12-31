# src/geometry/curve/AutoMovieGeometryPeriodicCubic.ts#AutoMovieGeometryPeriodicCubic.create

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Values at equal steps around a turn determine the closed cubic with continuous slope and curvature. [createPeriodicCubic](../../../src/internal/periodic-cubic/createPeriodicCubic.ts) prepares it for two unrelated Human owners. [The outline of a tooth crown](../../../../human/src/internal/head/mouth-construction/readHumanCrownSketch.ts) takes the share of each of eight points from one cubic per point. [The lines of an ear](../../../../human/src/internal/profile-loft/face/shapeHumanEar.ts) take the cubic through measured places. The function knows only numbers and phases. Neither caller reads a range, so none is enclosed for them.

[Line 7](../../../src/geometry/curve/AutoMovieGeometryPeriodicCubic.test.ts#L7) counts the reads of the samples and edits them after the preparation. [Line 123](../../../src/geometry/curve/AutoMovieGeometryPeriodicCubic.test.ts#L123) scales the samples by a power of two up to values near the limit, expects the same digits and a range that ends at the samples, and expects larger values to be refused. The cited cases passed locally.

`src/geometry/curve/AutoMovieGeometryPeriodicCubic.test.ts#one cyclic solve serves all phases and one frozen enclosure across edits`

`src/geometry/curve/AutoMovieGeometryPeriodicCubic.test.ts#keeps the bits of large samples and refuses those whose solve could overflow`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Two runs around the turn solve the curvatures of m values in a number of operations proportional to m, where dense elimination takes about m³/3. The range is enclosed only when it is asked for. No mesh or mass is requested or built.
- Shape construction: Applied. The curve is held as one cubic per step without samples of it.
- Spatial queries: Not applicable. The preparation searches nothing. A read finds its step by one division.
- Coupling: Applied. The curvature equations couple every value around the turn. The two runs start from what comes round the whole turn, so the first and the last step meet with the same slope and curvature. Natural ends would break that joint.
- Numerical decisions: Applied. One comparison over the largest value refuses input whose solve or readings could leave binary64. Its bound is above every term that the solve and a read form, so no later step needs a check. No sign of the curve is decided.
- Approximation: None is made in real arithmetic. The two runs are the exact factors of the equations. Let Y be the largest value, h the step, R the largest right-hand side, at most 24Y/h², and u = 2^-53. The curvatures are within about 10uR + 21uY/h² of the solution by dense elimination. The equations have diagonal four against two neighbours of one, so an error in a right-hand side reaches the curvatures at no more than half its size.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared object owns copies of the values, the curvatures and the slopes, and both readers use them. A direct read would have to solve the equations again for every angle. The crown solves its eight cubics once when its module loads, and an ear prepares each of its lines once. An edited value needs a new preparation, because each curvature depends on every value, and restored values give the same bits again. Nothing is kept outside the object.

- satisfied: true

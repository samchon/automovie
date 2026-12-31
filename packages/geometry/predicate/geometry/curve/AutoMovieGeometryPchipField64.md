# src/geometry/curve/AutoMovieGeometryPchipField64.ts#AutoMovieGeometryPchipField64.prototype.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A prepared field gives all of its components, or their first or second derivatives, at one coordinate. [preparePchipField](../../../src/internal/curve-interpolation/preparePchipField.ts) accepts any number of components and slope rows for some or all stations. [readPchipFieldAt](../../../src/internal/curve-interpolation/readPchipFieldAt.ts) continues the outer cubics beyond the stations. The class assumes no unit, part or component count.

Two calculations read it with unrelated data. The [nose](../../../../human/src/internal/profile-loft/face/drawHumanNose.ts) reads three shape shares of its ridge from a constant table over the way down from the root. The [head sections](../../../../human/src/internal/profile-loft/face/prepareHumanHeadSections.ts) read one axial station per meridian from rows that follow the jaw of the given head, so their component count depends on that jaw. Both ask for values with calculated slopes. The derivatives, supplied slopes and the continuation belong to the same cubics and have their own cases.

[Line 7](../../../src/geometry/curve/AutoMovieGeometryPchipField64.test.ts#L7) counts the coefficient rows that a read selects, and [line 41](../../../src/geometry/curve/AutoMovieGeometryPchipField64.test.ts#L41) reads derivatives whose terms overflow. The cited cases passed locally.

`src/geometry/curve/AutoMovieGeometryPchipField64.test.ts#owns one support snapshot and selects only one coefficient row per query`

`src/geometry/curve/AutoMovieGeometryPchipField64.test.ts#derivatives avoid overflowing terms when the cubic result is representable`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. One search and one offset serve all C components, where scalar curves search C times. Only the requested order is evaluated. Slope rows for every station skip the slope law during preparation, and a row for one end skips the rule of that end. No mesh or mass is requested or built.
- Shape construction: Applied. The field is held as one cubic per interval and component.
- Spatial queries: Applied. The interval is found by bisection in about log2(n) reads. An inner station belongs to the interval on its right.
- Coupling: Applied. Components share the offset only, so an exact evaluation of one leaves the others on the ordinary path.
- Numerical decisions: Applied. The interval is decided by exact comparisons. A Horner sum that overflows is repeated with exact fractions.
- Approximation: None is made in real arithmetic. Let S be the largest of the secant and the two slopes of an interval, w its width, V its largest value and u = 2^-53. Inside the interval a value is within about 150uSw + 2uV and a first derivative within about 300uS of the cubic through the same slopes, to first order in the normal range. Scalar curves over the same data run the same operations and return the same bits. The continuation beyond the stations is the requested rule and bounds no source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The constructor copies and freezes the stations and rows and prepares every coefficient once. No read calculates a slope or a secant again. A changed input needs a new field, and the old one keeps its answers. The class keeps nothing outside its instance.

The nose holds its field once per module, because the table is constant. The head sections build one field per drawing of a head, and none if the jaw moves no meridian. They keep the last row they read, so the meridians of one station share one read. The neck and the vault can reject a station after one meridian, so they keep scalar curves instead of reading a whole row.

- satisfied: true

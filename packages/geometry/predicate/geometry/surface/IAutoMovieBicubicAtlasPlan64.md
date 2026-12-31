# src/geometry/surface/IAutoMovieBicubicAtlasPlan64.ts#IAutoMovieBicubicAtlasPlan64.IResult.cross

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[IAutoMovieBicubicAtlasPlan64.IResult.cross](../../../src/geometry/surface/IAutoMovieBicubicAtlasPlan64.ts) is a field of the plan that [bicubicAtlasPlan64](../../../src/internal/curve/engineCurve/bicubicAtlasPlan64.ts) returns. It holds `AutoMovieGeometrySolidVector.cross` itself. [Atlas emission](../../../src/internal/curve/engineCurveBicubicAtlasEmit64/emit.ts) forms the normal of any patch from its two derivatives with it. The result keeps the product of both input units and has no threshold.

`src/geometry/surface/IAutoMovieBicubicAtlasPlan64.test.ts#IResult.norm and IResult.cross stay accurate across extreme scales, preserve raw units, and reuse the prepared plan across probes` checks hand, unit, exchanged and equal operands at three sizes. It has not run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Six products and three differences per normal. The callback reads no patch and no control. No mass is computed.
- Shape construction: The callback makes no vertex. The order of the two derivatives decides the side of the normal, and emission always gives the derivative along u first.
- Spatial queries: Not applicable. Both derivatives are given.
- Coupling: Each coordinate is one two by two minor, so nothing is solved or fitted again.
- Numerical decisions: None are made here. Emission marks a vertex regular only where the length of the product is positive and finite, so a product that vanishes or overflows gives no false normal.
- Approximation: None is fitted. To first order each coordinate is off by at most 2u times the sum of its two absolute products, where u is 2^-53.

Oblique derivatives have no case at this callback, although the [vector tests](../../../src/geometry/solid/AutoMovieGeometrySolidVector.test.ts) cover them for the same function. An independent review and the package suite are still outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The plan stores a reference to a function without state. Calls therefore neither rebuild nor change the plan, and an edited patch needs a new plan only for its cells.

`src/geometry/surface/IAutoMovieBicubicAtlasPlan64.test.ts#IResult.norm and IResult.cross stay accurate across extreme scales, preserve raw units, and reuse the prepared plan across probes` counts no control reads during calls and compares the product of an edited and restored plan.

- satisfied: true

# src/geometry/surface/IAutoMovieBicubicAtlasPlan64.ts#IAutoMovieBicubicAtlasPlan64.IResult.norm

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[IAutoMovieBicubicAtlasPlan64.IResult.norm](../../../src/geometry/surface/IAutoMovieBicubicAtlasPlan64.ts) is a field of the plan that [bicubicAtlasPlan64](../../../src/internal/curve/engineCurve/bicubicAtlasPlan64.ts) returns. It holds `AutoMovieGeometrySolidVector.norm` itself. [Atlas emission](../../../src/internal/curve/engineCurveBicubicAtlasEmit64/emit.ts) divides a normal by this length and decides with it whether the normal exists.

`src/geometry/surface/IAutoMovieBicubicAtlasPlan64.test.ts#IResult.norm and IResult.cross stay accurate across extreme scales, preserve raw units, and reuse the prepared plan across probes` checks zero and lengths from 1e-200 to 1e200. It has not run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One square root per length. No patch, mesh or mass is read or made.
- Shape construction: Not applicable. The result is one number.
- Spatial queries: Not applicable. The vector is given.
- Coupling: The coordinates meet only in one sum of squares.
- Numerical decisions: None are made here. The length is zero only for the zero vector, because [hypotBinary64](../../../src/internal/binary64/binary64Operations/hypotBinary64.ts) scales small coordinates up before it squares them.
- Approximation: None is fitted. The length is off by less than three units in the last place. A length beyond the range is infinity, which emission treats as no normal.

An independent review and the package suite are still outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The plan stores a reference to a function without state, so one plan serves any number of lengths without a rebuild.

`src/geometry/surface/IAutoMovieBicubicAtlasPlan64.test.ts#IResult.norm and IResult.cross stay accurate across extreme scales, preserve raw units, and reuse the prepared plan across probes` counts no control reads during calls and compares the length of an edited and restored plan.

- satisfied: true

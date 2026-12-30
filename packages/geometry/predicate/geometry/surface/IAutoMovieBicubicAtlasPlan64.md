# src/geometry/surface/IAutoMovieBicubicAtlasPlan64.ts#IAutoMovieBicubicAtlasPlan64.IResult.cross

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[IAutoMovieBicubicAtlasPlan64.IResult.cross](../../../src/geometry/surface/IAutoMovieBicubicAtlasPlan64.ts), through [bicubicAtlasPlan64.ts](../../../src/internal/curve/engineCurve/bicubicAtlasPlan64.ts), binds the prepared plan callback to SolidVector.cross for two analytic patch derivatives. The output retains the product of input units.

[IAutoMovieBicubicAtlasPlan64.test.ts](../../../src/geometry/surface/IAutoMovieBicubicAtlasPlan64.test.ts) checks parallel vectors, reversed order and scaling. Compare a signed basis and oblique derivatives with independent minors.

The current changes remain unverified. Independent controls and affected consumer suites remain unverified for this page.

Related assertions appear in `src/geometry/surface/IAutoMovieBicubicAtlasPlan64.test.ts#IResult.norm and IResult.cross stay accurate across extreme scales, preserve raw units, and reuse the prepared plan across probes`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The callback reads six scalars, evaluates six products and three differences, and builds no patches, controls or mass totals.
- Shape construction: No normalized vertex or face is emitted. The derivative order sets the normal convention at the consumer.
- Spatial queries: There is no point search or pruning inside the callback.
- Coupling: [The cross kernel](../../../src/internal/vectors/tuple3/cross.ts) forms each signed minor directly from the supplied pair. The plan does not refit either derivative.
- Numerical decisions: Compare raw components with exact minors near parallelism. This arithmetic callback is not itself a certified face orientation predicate.
- Approximation: Check antisymmetry and scale in addition to direction. No fitted normal changes the magnitude.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The plan stores a function reference. Count zero control rereads for the first and later calls. Change a derivative and restore it, comparing fresh tuples while leaving the plan intact.

- satisfied: false

# src/geometry/surface/IAutoMovieBicubicAtlasPlan64.ts#IAutoMovieBicubicAtlasPlan64.IResult.norm

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[IAutoMovieBicubicAtlasPlan64.IResult.norm](../../../src/geometry/surface/IAutoMovieBicubicAtlasPlan64.ts), through [bicubicAtlasPlan64.ts](../../../src/internal/curve/engineCurve/bicubicAtlasPlan64.ts), provides SolidVector.norm to atlas emission for the length of a supplied three-component vector in its own units.

[IAutoMovieBicubicAtlasPlan64.test.ts](../../../src/geometry/surface/IAutoMovieBicubicAtlasPlan64.test.ts) covers zero and scales from 1e-200 through 1e200. Compare an independent scaled square root.

Related assertions appear in `src/geometry/surface/IAutoMovieBicubicAtlasPlan64.test.ts#IResult.norm and IResult.cross stay accurate across extreme scales, preserve raw units, and reuse the prepared plan across probes`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [The norm kernel](../../../src/internal/vectors/tuple3/norm.ts) uses one [hypotBinary64](../../../src/internal/binary64/binary64Operations/hypotBinary64.ts) call, which replaces a direct square root that can lose exponent range. No control net, mesh or mass is reconstructed.
- Shape construction: The callback returns a scalar. It emits no atlas vertices.
- Spatial queries: Length of a supplied derivative requires no tree or witness selection.
- Coupling: The three components share power-of-two scaling when required. There is no iterative solve.
- Numerical decisions: Check exact zero and nonzero underflow-prone magnitudes independently. Avoid using rounded length alone to establish face orientation.
- Approximation: Compare the scaled length with a high-precision square root under the length kernel allowance, without fitting the derivative.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The callback reads only its vector and retains no result. Count zero patch control reads through repeated probes and compare after changing and restoring one component.

- satisfied: false

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.quantity

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`quantity` delegates once to `src/internal/primitives/measure/declareMeasureQuantity.ts#declareMeasureQuantity`, returning `{ dimension }`. The public file imports only `@automovie/interface` and its own internal directory, performs no lookup or evaluation, and passes the named dimension unchanged. `packages/geometry/src/internal/part-model/bindPartSpaceQuantities.ts` resolves dimensions through `drawModel` and `modelArithmetic`, and `packages/geometry/src/internal/part-model/evaluatePartExpression.ts` evaluates expressions in binary64.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.sum

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`sum` delegates once to `src/internal/primitives/measure/declareMeasureSum.ts#declareMeasureSum`, emitting a left-associated chain of `{ operator: "+", left, right }` nodes in authored order without adding or normalizing terms. `packages/geometry/src/internal/model-draw/modelArithmetic.ts`, invoked by `bindPartSpaceQuantities.ts` and `evaluatePartExpression.ts`, applies binary64 addition and unit checks after draw binding.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.difference

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`difference` delegates once to `src/internal/primitives/measure/declareMeasureDifference.ts#declareMeasureDifference`, emitting `{ operator: "-", left: from, right: away }` with operands preserved unchanged. `packages/geometry/src/internal/part-model/bindPartSpaceQuantities.ts` and `packages/geometry/src/internal/model-draw/modelArithmetic.ts` evaluate subtraction and propagate invalid values into findings.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.product

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`product` delegates once to `src/internal/primitives/measure/declareMeasureProduct.ts#declareMeasureProduct`, nesting `{ operator: "*", left, right }` nodes left to right in authored order without multiplying or simplifying factors. `packages/geometry/src/internal/model-draw/modelArithmetic.ts` evaluates products and derives unit exponents; `bindPartSpaceQuantities.ts` supplies bound values.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.ratio

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`ratio` delegates once to `src/internal/primitives/measure/declareMeasureRatio.ts#declareMeasureRatio`, returning `{ operator: "/", left: part, right: whole }` without injecting zero terms or rewriting literals. Literal unit inference, division by zero and unit checks are evaluated in `packages/geometry/src/internal/model-draw/modelArithmetic.ts` after `bindPartSpaceQuantities.ts` binds the draw.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.power

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`power` delegates once to `src/internal/primitives/measure/declareMeasurePower.ts#declareMeasurePower`, producing `{ operator: "^", left: base, right: exponent }` without evaluating or simplifying operands. `packages/geometry/src/internal/model-draw/modelArithmetic.ts` checks exponents and unit multiplication during draw binding through `bindPartSpaceQuantities.ts`.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.least

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`least` delegates once to `src/internal/primitives/measure/declareMeasureLeast.ts#declareMeasureLeast`, nesting `{ operator: "min", left, right }` in authored order without choosing locally. `packages/geometry/src/internal/model-draw/modelArithmetic.ts` selects the minimum after `bindPartSpaceQuantities.ts` binds operands in the occurrence scope.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.greatest

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`greatest` delegates once to `src/internal/primitives/measure/declareMeasureGreatest.ts#declareMeasureGreatest`, nesting `{ operator: "max", left, right }` over authored values without evaluating them. `packages/geometry/src/internal/model-draw/modelArithmetic.ts` evaluates the maximum after `bindPartSpaceQuantities.ts` binds participating dimensions.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.gt

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`gt` delegates once to `src/internal/primitives/measure/declareMeasureGt.ts#declareMeasureGt`, returning `{ operator: ">", left, right }` without comparing values or coercing units. `packages/geometry/src/internal/model-draw/modelArithmetic.ts` checks matching dimensions and yields unitless `1` or `0` after `bindPartSpaceQuantities.ts` resolves operands.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.sqrt

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`sqrt` delegates once to `src/internal/primitives/measure/declareMeasureSqrt.ts#declareMeasureSqrt`, returning `{ function: "sqrt", of }` with the authored operand unchanged. `packages/geometry/src/internal/model-draw/modelFunction.ts` evaluates the root through `modelArithmetic.ts` and divides unit exponents after `bindPartSpaceQuantities.ts` binds values.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.cbrt

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`cbrt` delegates once to `src/internal/primitives/measure/declareMeasureCbrt.ts#declareMeasureCbrt`, returning `{ function: "cbrt", of }` untouched. `packages/geometry/src/internal/model-draw/modelFunction.ts` and `modelArithmetic.ts` evaluate the cube root and divide unit exponents during binding through `bindPartSpaceQuantities.ts`.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.exp

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`exp` delegates once to `src/internal/primitives/measure/declareMeasureExp.ts#declareMeasureExp`, producing `{ function: "exp", of }` with no local approximation or rounding. `packages/geometry/src/internal/model-draw/modelFunction.ts` evaluates the exponential in binary64 after `bindPartSpaceQuantities.ts` resolves the operand and unit rules.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.ln

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`ln` delegates once to `src/internal/primitives/measure/declareMeasureLn.ts#declareMeasureLn`, returning `{ function: "ln", of }`. `packages/geometry/src/internal/model-draw/modelFunction.ts` evaluates the natural logarithm and reports domain violations after `bindPartSpaceQuantities.ts` binds the expression.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.floor

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`floor` delegates once to `src/internal/primitives/measure/declareMeasureFloor.ts#declareMeasureFloor`, returning `{ function: "floor", of }` without rounding or checking units locally. `packages/geometry/src/internal/model-draw/modelFunction.ts` applies deterministic floor after `bindPartSpaceQuantities.ts` binds and checks the unitless input.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.sin

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`sin` delegates once to `src/internal/primitives/measure/declareMeasureSin.ts#declareMeasureSin`, returning `{ function: "sin", of }` with no angle conversion or table evaluation locally. `packages/geometry/src/internal/model-draw/modelFunction.ts` evaluates the sine in degrees after `bindPartSpaceQuantities.ts` binds the dimension.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.cos

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`cos` delegates once to `src/internal/primitives/measure/declareMeasureCos.ts#declareMeasureCos`, producing `{ function: "cos", of }` with no local trigonometry. `packages/geometry/src/internal/model-draw/modelFunction.ts` evaluates the cosine in degrees through `modelArithmetic.ts` with dimensions bound by `bindPartSpaceQuantities.ts`.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.tan

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`tan` delegates once to `src/internal/primitives/measure/declareMeasureTan.ts#declareMeasureTan`, returning `{ function: "tan", of }` with no local conversion or domain clamping. `packages/geometry/src/internal/model-draw/modelFunction.ts` evaluates the tangent in degrees and emits domain findings after `bindPartSpaceQuantities.ts` resolves the dimension.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.asin

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`asin` delegates once to `src/internal/primitives/measure/declareMeasureAsin.ts#declareMeasureAsin`, returning `{ function: "asin", of }` without solving or clamping locally. `packages/geometry/src/internal/model-draw/modelFunction.ts` evaluates the inverse sine in degrees and reports out-of-domain ratios after `bindPartSpaceQuantities.ts` binds inputs.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.acos

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`acos` delegates once to `src/internal/primitives/measure/declareMeasureAcos.ts#declareMeasureAcos`, returning `{ function: "acos", of }` with no local solver, table or tolerance. `packages/geometry/src/internal/model-draw/modelFunction.ts` evaluates the inverse cosine in degrees and reports invalid ratios after binding through `bindPartSpaceQuantities.ts`.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.atan

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`atan` delegates once to `src/internal/primitives/measure/declareMeasureAtan.ts#declareMeasureAtan`, returning `{ function: "atan", of }` without evaluating inverse trigonometry or altering units locally. `packages/geometry/src/internal/model-draw/modelFunction.ts` evaluates the arctangent in degrees after `bindPartSpaceQuantities.ts` resolves the value.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.ordered

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`ordered` delegates once to `src/internal/primitives/measure/declareMeasureOrdered.ts#declareMeasureOrdered`, returning `{ function: "ordered", ...input }`. Keys, values, index and optional location pass unchanged with no local sorting or rank lookup. `packages/geometry/src/internal/model-draw/orderedIndex.ts` and `modelArithmetic.ts` read keys and values in rank order after `bindPartSpaceQuantities.ts` binds the expression.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.triangle

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`triangle` delegates once to `src/internal/primitives/measure/declareMeasureTriangle.ts#declareMeasureTriangle`, shallow-copying the authored triangle relation. All five variants (`projection`, `incline`, `run`, `inclination`, `offset`) retain their side names, angle names and sign sense without local solving. `packages/geometry/src/internal/model-draw/modelMeasure.ts` evaluates the right-triangle formulas through `modelArithmetic.ts` and reports singular or unreachable inputs.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.distance

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`distance` delegates once to `src/internal/primitives/measure/declareMeasureDistance.ts#declareMeasureDistance`, returning `{ type: "distance", offsets }` with the authored two- or three-element dimension tuple unchanged. `packages/geometry/src/internal/model-draw/modelMeasure.ts` evaluates Euclidean length in binary64 and reports mismatched units after `bindPartSpaceQuantities.ts` binds dimensions.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.solve

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`solve` delegates once to `src/internal/primitives/measure/declareMeasureSolve.ts#declareMeasureSolve`, returning `{ type: "solve", ...input }`. The measured expression or outline, target value, bounds and location pass unchanged with no local root evaluation, sampling or bracketing. `packages/geometry/src/internal/model-draw/modelSolve.ts` performs deterministic inverse solving during draw resolution and reports unreachable or undecided cases after `bindPartSpaceQuantities.ts` binds dimensions.

- satisfied: true

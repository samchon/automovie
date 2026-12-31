# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.quantity

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`quantity` delegates once to `src/internal/primitives/measure/declareMeasureQuantity.ts#declareMeasureQuantity`, which returns `{ dimension }`. The wrapper imports only `@automovie/interface` and its own internal directory. It does not look up a value, branch on whether an input is numeric, or evaluate a dimension.

The compiler evaluates the named dimension after binding the draw. `packages/geometry/src/internal/part-model/bindPartSpaceQuantities.ts` resolves local and inherited dimensions through `drawModel` and `modelArithmetic`, and `packages/geometry/src/internal/part-model/evaluatePartExpression.ts` evaluates the resulting expression in binary64. No shape, mass, fit or placement is computed here.

`src/primitives/assembly/measure.test.ts#measure names quantities and composes arithmetic with literal ratios` passes a named `width` quantity into a compiled box and observes the fixed size. The case is written but not run here.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.sum

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`sum` delegates once to `src/internal/primitives/measure/declareMeasureSum.ts#declareMeasureSum`. The helper builds a left-associated chain of interface `{ operator: "+", left, right }` nodes in the caller's written order; it adds no terms, evaluates no values and does not normalize the expression. The public wrapper imports only the interface type and that own helper.

Evaluation belongs to `packages/geometry/src/internal/model-draw/modelArithmetic.ts`, called by `bindPartSpaceQuantities.ts` and `evaluatePartExpression.ts`. It applies binary64 addition and unit checks after the compiler binds the draw.

`src/primitives/assembly/measure.test.ts#measure names quantities and composes arithmetic with literal ratios` compiles `sum([side, 0.1, 0.1])` as `0.4` metres. `src/primitives/assembly/measure.test.ts#measure reports two independent faults in order and keeps a sibling compiled` shows that faulty sibling inputs do not alter this node. Execution and independent review remain open.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.difference

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`difference` calls only `src/internal/primitives/measure/declareMeasureDifference.ts#declareMeasureDifference`, which emits `{ operator: "-", left: from, right: away }`. Both authored operands remain in their written slots. The primitive neither subtracts nor checks positivity; those checks belong to the model compiler.

The draw binder `packages/geometry/src/internal/part-model/bindPartSpaceQuantities.ts` and `packages/geometry/src/internal/model-draw/modelArithmetic.ts` evaluate subtraction and propagate the result into shape binding. Invalid negative sizes remain visible to the compiler as findings.

`src/primitives/assembly/measure.test.ts#measure names quantities and composes arithmetic with literal ratios` checks the positive difference, while `src/primitives/assembly/measure.test.ts#measure reports two independent faults in order and keeps a sibling compiled` checks that a reversed `difference(0.2, 0.4)` produces the compiler's range finding at the height path without disturbing the good sibling. These cases are written, not run in this review.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.product

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`product` calls only `src/internal/primitives/measure/declareMeasureProduct.ts#declareMeasureProduct`. It nests `{ operator: "*", left, right }` nodes from left to right over the authored factors, preserving factor order and values without multiplying them.

`packages/geometry/src/internal/model-draw/modelArithmetic.ts` evaluates products and derives unit exponents before part binding; `bindPartSpaceQuantities.ts` supplies the bound values. The primitive neither simplifies factors nor chooses units.

`src/primitives/assembly/measure.test.ts#measure names quantities and composes arithmetic with literal ratios` checks `product([2, side, 3])` and the existing product case in `src/primitives/measure.test.ts#measure multiplies, divides and selects extrema through compiled draws` checks a dimension-times-literal chain and the incompatible-unit finding. Written tests only; no execution or independent review here.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.ratio

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`ratio` calls only `src/internal/primitives/measure/declareMeasureRatio.ts#declareMeasureRatio`, which returns the plain `{ operator: "/", left: part, right: whole }` expression. It does not inject zero terms or otherwise rewrite literal operands to manufacture units. The public JSDoc on `AutoMovieArchetypeMeasure.ratio` carries the same statement without the obsolete #9548 G4 warning.

Literal unit inference, division by zero and unit checks are evaluated in `packages/geometry/src/internal/model-draw/modelArithmetic.ts` after `bindPartSpaceQuantities.ts` binds the draw. Invalid divisors are left for its findings.

The migrated named-ratio assertion from the old test is covered by `src/primitives/assembly/measure.test.ts#measure names quantities and composes arithmetic with literal ratios`: fixed `part=0.3` and `whole=0.6` give `share=0.5`; `0.3 / whole` and `whole / 2` cover both literal positions. `src/primitives/assembly/measure.test.ts#measure preserves invalid ratio and ordered inputs for compiler findings` retains a zero divisor for the compiler. No run or independent review is claimed.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.power

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`power` delegates once to `src/internal/primitives/measure/declareMeasurePower.ts#declareMeasurePower`, producing the interface `{ operator: "^", left: base, right: exponent }` node. Neither operand is evaluated, simplified or converted to a table. The wrapper uses only the interface type and its own helper.

`packages/geometry/src/internal/model-draw/modelArithmetic.ts` checks exponents and unit multiplication during draw binding through `bindPartSpaceQuantities.ts`. The primitive has no numerical solver or tolerance.

`src/primitives/assembly/measure.test.ts#measure names quantities and composes arithmetic with literal ratios` compiles `power(side, 2)` into the `area` law at `0.04` square metres. This case is written for CI verification and has not run here.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.least

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`least` calls only `src/internal/primitives/measure/declareMeasureLeast.ts#declareMeasureLeast`, which emits nested `{ operator: "min", left, right }` nodes in the authored order. It chooses no value locally and retains every term for evaluation. Only the interface and that helper are imported.

The draw evaluator in `packages/geometry/src/internal/model-draw/modelArithmetic.ts` reads both operands and selects the minimum; `bindPartSpaceQuantities.ts` binds them in the occurrence scope. No tolerance or fallback is hidden in this builder.

`src/primitives/assembly/measure.test.ts#measure names quantities and composes arithmetic with literal ratios` checks the minimum of three literals in one ordering; the legacy `src/primitives/measure.test.ts#measure multiplies, divides and selects extrema through compiled draws` keeps the reordered extrema cases. These cases remain unexecuted in this review.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.greatest

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`greatest` delegates once to `src/internal/primitives/measure/declareMeasureGreatest.ts#declareMeasureGreatest`, which nests `{ operator: "max", left, right }` over the caller's values without evaluating them. The public file imports only the interface and its own internal helper.

`packages/geometry/src/internal/model-draw/modelArithmetic.ts` evaluates the maximum after the compiler binds the participating dimensions through `bindPartSpaceQuantities.ts`. The builder has no local comparison, tolerance or fallback.

`src/primitives/assembly/measure.test.ts#measure names quantities and composes arithmetic with literal ratios` asserts the greatest of three literals; `src/primitives/measure.test.ts#measure multiplies, divides and selects extrema through compiled draws` records the reordered forms. No test execution or independent review is asserted here.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.gt

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`gt` delegates once to `src/internal/primitives/measure/declareMeasureGt.ts#declareMeasureGt`, returning the interface comparison `{ operator: ">", left, right }`. It does not compare values, branch on types or coerce units. The wrapper imports only the interface type and that helper.

`packages/geometry/src/internal/model-draw/modelArithmetic.ts` enforces matching dimensions and produces unitless `1` or `0` after `bindPartSpaceQuantities.ts` resolves both operands. A mismatched comparison remains a compiler finding.

`src/primitives/assembly/measure.test.ts#measure names quantities and composes arithmetic with literal ratios` tests `side > 0.1` as `1` and `side > 0.3` as `0`. The case is written but not executed here.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.sqrt

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`sqrt` calls only `src/internal/primitives/measure/declareMeasureSqrt.ts#declareMeasureSqrt`, returning `{ function: "sqrt", of }`. The authored operand is passed unchanged to the interface AST; no root is taken and no unit is divided in this package.

`packages/geometry/src/internal/model-draw/modelFunction.ts` evaluates the root through `modelArithmetic.ts` and divides unit exponents; `bindPartSpaceQuantities.ts` supplies bound values. `src/primitives/assembly/measure.test.ts#measure evaluates unary functions, ordered picks, triangle laws and solves` compiles the square root of an area to three metres. The case has not been run here.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.cbrt

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`cbrt` delegates once to `src/internal/primitives/measure/declareMeasureCbrt.ts#declareMeasureCbrt`, returning `{ function: "cbrt", of }` with the authored expression untouched. The primitive imports no math library and contains no approximation.

The cube root and its unit exponent division are evaluated by `packages/geometry/src/internal/model-draw/modelFunction.ts` and `modelArithmetic.ts` during draw binding; `bindPartSpaceQuantities.ts` owns the bound expression. `src/primitives/assembly/measure.test.ts#measure evaluates unary functions, ordered picks, triangle laws and solves` checks `cbrt(volume)` as two metres. Execution is pending.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.exp

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`exp` calls only `src/internal/primitives/measure/declareMeasureExp.ts#declareMeasureExp`, producing `{ function: "exp", of }`. No exponential is approximated, no input rounded and no store retained here.

The compiler evaluates the unary function with the deterministic binary64 math owned by `packages/geometry/src/internal/model-draw/modelFunction.ts`; `bindPartSpaceQuantities.ts` resolves the operand and unit rules. `src/primitives/assembly/measure.test.ts#measure evaluates unary functions, ordered picks, triangle laws and solves` checks the `exp(ln(ratio))` round trip at `0.5` within the stated tolerance in the test. No execution is claimed.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.ln

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`ln` delegates once to `src/internal/primitives/measure/declareMeasureLn.ts#declareMeasureLn`, returning `{ function: "ln", of }`. The operand and any invalid values are left for the compiler; the wrapper imports only the interface and this helper.

`packages/geometry/src/internal/model-draw/modelFunction.ts` evaluates the natural logarithm and rejects inputs outside its domain after `bindPartSpaceQuantities.ts` binds the expression. The written `src/primitives/assembly/measure.test.ts#measure evaluates unary functions, ordered picks, triangle laws and solves` case exercises the round trip; it has not run here.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.floor

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`floor` calls only `src/internal/primitives/measure/declareMeasureFloor.ts#declareMeasureFloor`, returning `{ function: "floor", of }` without rounding the authored value or checking its unit. No hidden conversion or table is present.

`packages/geometry/src/internal/model-draw/modelFunction.ts` applies the deterministic floor after `bindPartSpaceQuantities.ts` binds the value and checks that it is unitless. `src/primitives/assembly/measure.test.ts#measure evaluates unary functions, ordered picks, triangle laws and solves` compiles `floor(2.75)` as `2`. The case is written for CI, not executed here.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.sin

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`sin` delegates once to `src/internal/primitives/measure/declareMeasureSin.ts#declareMeasureSin`, returning `{ function: "sin", of }`. It does not read degrees, convert angles or evaluate a trigonometric table locally.

The angle in degrees and the binary64 sine are handled by `packages/geometry/src/internal/model-draw/modelFunction.ts` after `bindPartSpaceQuantities.ts` binds the dimension. `src/primitives/assembly/measure.test.ts#measure evaluates unary functions, ordered picks, triangle laws and solves` checks `sin(30 degrees)` at one half within the test tolerance. No run is claimed.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.cos

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`cos` calls only `src/internal/primitives/measure/declareMeasureCos.ts#declareMeasureCos`, producing `{ function: "cos", of }`. The public wrapper contains no trigonometry; it forwards the authored expression unchanged.

`packages/geometry/src/internal/model-draw/modelFunction.ts` evaluates the cosine in degrees through `modelArithmetic.ts`, with dimensions bound in `bindPartSpaceQuantities.ts`. The `cosine` assertion in `src/primitives/assembly/measure.test.ts#measure evaluates unary functions, ordered picks, triangle laws and solves` uses the closed-form `sqrt(3)/2` expectation; it has not been executed here.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.tan

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`tan` delegates once to `src/internal/primitives/measure/declareMeasureTan.ts#declareMeasureTan`, returning `{ function: "tan", of }` with no local angle conversion, approximation or domain clamping.

`packages/geometry/src/internal/model-draw/modelFunction.ts` owns the binary64 tangent and its domain findings after `bindPartSpaceQuantities.ts` resolves the dimension. `src/primitives/assembly/measure.test.ts#measure evaluates unary functions, ordered picks, triangle laws and solves` checks `tan(30 degrees)` against `1/sqrt(3)` within the tolerance. Execution remains pending.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.asin

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`asin` calls only `src/internal/primitives/measure/declareMeasureAsin.ts#declareMeasureAsin`, returning `{ function: "asin", of }`. The wrapper does not solve an angle or clamp a ratio; authored inputs reach the compiler unchanged.

`packages/geometry/src/internal/model-draw/modelFunction.ts` evaluates the inverse sine in degrees and reports out-of-domain values after binding through `bindPartSpaceQuantities.ts`. The `arcsine` field in `src/primitives/assembly/measure.test.ts#measure evaluates unary functions, ordered picks, triangle laws and solves` checks the 30-degree result. This test is unexecuted here.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.acos

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`acos` delegates once to `src/internal/primitives/measure/declareMeasureAcos.ts#declareMeasureAcos`, returning `{ function: "acos", of }`. It contains no angle solver, table or tolerance and imports only the interface and its helper.

`packages/geometry/src/internal/model-draw/modelFunction.ts` calculates the inverse cosine in degrees and reports invalid ratios; `bindPartSpaceQuantities.ts` owns binding. `src/primitives/assembly/measure.test.ts#measure evaluates unary functions, ordered picks, triangle laws and solves` asserts 60 degrees for ratio one half. No execution or independent review is claimed.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.atan

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`atan` calls only `src/internal/primitives/measure/declareMeasureAtan.ts#declareMeasureAtan`, returning `{ function: "atan", of }`. The authored ratio is forwarded without evaluating inverse trigonometry or changing units locally.

The compiler's `packages/geometry/src/internal/model-draw/modelFunction.ts` applies the binary64 arctangent in degrees after `bindPartSpaceQuantities.ts` resolves the value. The `arctangent` expectation of 45 degrees in `src/primitives/assembly/measure.test.ts#measure evaluates unary functions, ordered picks, triangle laws and solves` is written for CI; it has not run in this review.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.ordered

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`ordered` delegates once to `src/internal/primitives/measure/declareMeasureOrdered.ts#declareMeasureOrdered`, which returns `{ function: "ordered", ...input }`. The `by`, `values`, `index` and optional `location` references pass through unchanged; this builder does not sort keys, evaluate ranks or build a lookup table. It imports only the interface and its own helper.

`packages/geometry/src/internal/model-draw/orderedIndex.ts` and `modelArithmetic.ts` read the keys and values in rank order after `bindPartSpaceQuantities.ts` binds the expression in the occurrence scope. `src/primitives/assembly/measure.test.ts#measure evaluates unary functions, ordered picks, triangle laws and solves` checks a selected rank maps key order to the corresponding value, not to the key list's order, and `src/primitives/assembly/measure.test.ts#measure preserves invalid ratio and ordered inputs for compiler findings` leaves an invalid rank for compiler reporting. These cases are written but not executed here.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.triangle

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`triangle` calls only `src/internal/primitives/measure/declareMeasureTriangle.ts#declareMeasureTriangle`, which returns a shallow copy of the authored interface triangle relation. All five variants (`projection`, `incline`, `run`, `inclination`, `offset`) keep their side names, angle names and sign sense unchanged; no trigonometric or geometric relation is solved in Archetypes.

`packages/geometry/src/internal/model-draw/modelMeasure.ts` evaluates the right-triangle formulas through `modelArithmetic.ts` and reports singular or unreachable inputs. `src/primitives/assembly/measure.test.ts#measure evaluates unary functions, ordered picks, triangle laws and solves` compiles all five variants and checks their closed-form values. The test is unexecuted here.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.distance

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`distance` delegates once to `src/internal/primitives/measure/declareMeasureDistance.ts#declareMeasureDistance`, returning `{ type: "distance", offsets }` with the authored two- or three-element dimension tuple unchanged. It computes no hypotenuse, root or unit conversion and imports no math module.

`packages/geometry/src/internal/model-draw/modelMeasure.ts` reads each named offset and evaluates the Euclidean length in binary64 after `bindPartSpaceQuantities.ts` binds the dimensions, reporting mismatched units. `src/primitives/assembly/measure.test.ts#measure evaluates unary functions, ordered picks, triangle laws and solves` checks the 3-4-5 diagonal as five metres. The case has not run here.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeMeasure.ts#AutoMovieArchetypeMeasure.solve

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`solve` calls only `src/internal/primitives/measure/declareMeasureSolve.ts#declareMeasureSolve`, returning `{ type: "solve", ...input }`. The measured expression or outline, target value, bounds and location pass through unchanged. The primitive does not evaluate roots, sample values or choose a bracket.

`packages/geometry/src/internal/model-draw/modelSolve.ts` performs deterministic inverse solving during draw resolution and reports unreachable or undecided cases after `bindPartSpaceQuantities.ts` binds dimensions. `src/primitives/assembly/measure.test.ts#measure evaluates unary functions, ordered picks, triangle laws and solves` compiles the open dimension solved from `2*x = 0.6` within its own bracket as `0.3`. This written case is not claimed as run.

- satisfied: true

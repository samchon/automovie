# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.figure

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`figure` forwards to `declareFigure` in `src/internal/primitives/garment-measure/declareFigure.ts`, which returns `{ id, value }` from the authored arguments. The helper imports only `IAutoMovieGarmentDeclaration` from `@automovie/interface` and performs no evaluation, lookup or default. Geometry evaluates the figure and its dependents in `src/internal/garment-cut/evaluateFigures.ts`, and the compiler owns drawing and cutting the garment. `evaluates symbolic figure formulas, functions and references in authored order` in `src/primitives/garment/garmentMeasure.test.ts` checks the authored figure order and references. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.section

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`section` forwards to `declareSection` in `src/internal/primitives/garment-measure/declareSection.ts`, which constructs one `IAutoMovieGarmentSum` over the four `section` measure nodes in `QUARTERS` order. It states a shared section measurement once as symbolic terms and performs no division, trigonometry or girth approximation. Geometry measures the named wearer section in `src/internal/garment-cut/evaluateFigures.ts` and `src/internal/garment-cut/collectSectionNames.ts`; the compiler and geometry cut provider supply the wearer sections. `measures wearer section quarters and height through a surface dressing` in `src/primitives/garment/garmentMeasure.test.ts` compares the section sum with the independently measured quarters. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.quarter

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`quarter` forwards to `declareQuarter` in `src/internal/primitives/garment-measure/declareQuarter.ts`, which returns the `{ type: "section", section, arc }` node unchanged. It imports only `@automovie/interface` and reads no geometry or measured section. Geometry measures the named arc in `src/internal/garment-cut/evaluateFigures.ts`; `collectSectionNames.ts` collects the requested section name. `measures wearer section quarters and height through a surface dressing` in `src/primitives/garment/garmentMeasure.test.ts` checks every quarter against the measured section product. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.sectionHeight

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`sectionHeight` forwards to `declareSectionHeight` in `src/internal/primitives/garment-measure/declareSectionHeight.ts`, which returns `{ type: "section-height", section }`. It imports only `@automovie/interface` and evaluates no height. Geometry reads the named section centre in `src/internal/garment-cut/evaluateFigures.ts`, and the compiler supplies the selected wearer section. `measures wearer section quarters and height through a surface dressing` in `src/primitives/garment/garmentMeasure.test.ts` checks the authored section height against the stated centre. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.landmark

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`landmark` forwards to `declareLandmark` in `src/internal/primitives/garment-measure/declareLandmark.ts`, which returns the authored landmark formula unchanged for any of the three interface node types. It imports only `@automovie/interface`, adds no fields and performs no landmark lookup. Geometry owns coordinate, distance and angle evaluation in `src/internal/garment-cut/evaluateFigures.ts`. `reads symbolic wearer landmarks from a stated surface frame` in `src/primitives/garment/garmentMeasure.test.ts` wraps a joint formula with this method. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.wearerJoint

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`wearerJoint` forwards to `declareWearerJoint` in `src/internal/primitives/garment-measure/declareWearerJoint.ts`, which returns `{ type: "wearerJoint", joint, axis }`. It imports only `@automovie/interface` and reads no joint coordinate. Geometry reads the named joint axis and reports a missing joint in `src/internal/garment-cut/evaluateFigures.ts`; the compiler and wearer providers supply joints. `reads symbolic wearer landmarks from a stated surface frame` and `reports missing wearer landmarks in figure and operand order` in `src/primitives/garment/garmentMeasure.test.ts` cover a stated joint and an absent joint. Those cases are written and have not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.wearerDistance

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`wearerDistance` forwards to `declareWearerDistance` in `src/internal/primitives/garment-measure/declareWearerDistance.ts`, which returns `{ type: "wearerDistance", from, to }`. It imports only `@automovie/interface` and computes no distance. Geometry computes the scaled binary64 distance and reports missing endpoints in declaration order in `src/internal/garment-cut/evaluateFigures.ts`. `reads symbolic wearer landmarks from a stated surface frame` and `reports missing wearer landmarks in figure and operand order` in `src/primitives/garment/garmentMeasure.test.ts` cover a measured pair and missing `from` then `to`. Those cases are written and have not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.wearerAngle

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`wearerAngle` forwards to `declareWearerAngle` in `src/internal/primitives/garment-measure/declareWearerAngle.ts`, which returns `{ type: "wearerAngle", from, to, run, rise }`. It imports only `@automovie/interface` and performs no trigonometry or axis validation. Geometry computes the signed degree slope and reports missing landmarks or an invalid projection in `src/internal/garment-cut/evaluateFigures.ts`. `reads symbolic wearer landmarks from a stated surface frame` and `reports invalid wearer angle projections at their formulas without dropping sibling figures` in `src/primitives/garment/garmentMeasure.test.ts` cover a valid slope and both invalid projection forms. Those cases are written and have not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.unknown

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`unknown` forwards to `declareUnknown` in `src/internal/primitives/garment-measure/declareUnknown.ts`, which returns a shallow copy of the authored unknown. It imports only `@automovie/interface` and performs no solving, bound check or rounding. Geometry owns the unknowns and fittings in `src/internal/garment-cut/fitPanels.ts`; invalid values remain authored for its findings. `solves an unknown to a stated run length and reads a valid limit without findings` in `src/primitives/garment/garmentMeasure.test.ts` uses this builder in a solved strip. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.fitting

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`fitting` forwards to `declareFitting` in `src/internal/primitives/garment-measure/declareFitting.ts`, which returns a shallow copy of the authored fitting step. It imports only `@automovie/interface` and performs no length evaluation or solve. Geometry owns the coupled length fitting and its findings in `src/internal/garment-cut/fitPanels.ts`. `solves an unknown to a stated run length and reads a valid limit without findings` in `src/primitives/garment/garmentMeasure.test.ts` checks the resulting run length. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.limit

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`limit` forwards to `declareLimit` in `src/internal/primitives/garment-measure/declareLimit.ts`, which returns a shallow copy of the authored limit. It imports only `@automovie/interface` and performs no range test, correction or warning classification. Geometry checks limits in declaration order in `src/internal/garment-cut/cutGarment.ts` and the compiler retains its findings. `reports authored limits in order while keeping the independent cut` and `solves an unknown to a stated run length and reads a valid limit without findings` in `src/primitives/garment/garmentMeasure.test.ts` cover an invalid pair and a valid solved limit. Those cases are written and have not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.formula

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`formula` forwards to `declareFormula` in `src/internal/primitives/garment-measure/declareFormula.ts`, which returns the authored interface formula unchanged. It imports only `@automovie/interface` and evaluates nothing. Geometry owns every formula operation in `src/internal/garment-cut/evaluateFigures.ts`, including its domain and range findings. `evaluates symbolic figure formulas, functions and references in authored order` in `src/primitives/garment/garmentMeasure.test.ts` passes literal and sum formulas through this method. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.point

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`point` forwards to `declarePoint` in `src/internal/primitives/garment-measure/declarePoint.ts`, which returns `{ x, y }` from the authored coordinates. It imports only `@automovie/interface` and computes no coordinate or transform. Geometry evaluates coordinates and places points in `src/internal/garment-cut/cutCoordinates.ts` and `src/internal/garment-cut/draftPanel.ts`. `draws a panel from constructed points, a Bezier curve and its arc-length midpoint` in `src/primitives/garment/garmentMeasure.test.ts` builds the panel corners with this method. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.curve

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`curve` forwards to `declareCurve` in `src/internal/primitives/garment-measure/declareCurve.ts`, which returns `{ from, bend, to }`. It imports only `@automovie/interface` and performs no Bezier sampling, arc-length measurement or tangent calculation. Geometry evaluates curves in `src/internal/garment-cut/cutParameter.ts` and `src/internal/garment-cut/draftPanel.ts`. `draws a panel from constructed points, a Bezier curve and its arc-length midpoint` in `src/primitives/garment/garmentMeasure.test.ts` uses the curve in an `along` construction. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.construction

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`construction` forwards to `declareConstruction` in `src/internal/primitives/garment-measure/declareConstruction.ts`, which returns the authored construction node unchanged for every interface variant. It imports only `@automovie/interface` and performs no point, tangent, intersection or clamp computation. Geometry owns all construction math in `src/internal/garment-cut/draftPanel.ts` and `src/internal/garment-cut/cutCoordinates.ts`. `draws a panel from constructed points, a Bezier curve and its arc-length midpoint` in `src/primitives/garment/garmentMeasure.test.ts` uses a point and an arc-length construction. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.sum

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`sum` forwards to `declareSum` in `src/internal/primitives/garment-measure/declareSum.ts`, which returns `{ type: "sum", values }` with the authored operands unchanged. It imports only `@automovie/interface` and performs no addition or validation. Geometry sums the terms in written order in `src/internal/garment-cut/evaluateFigures.ts` and owns overflow and operand findings. `evaluates symbolic figure formulas, functions and references in authored order` in `src/primitives/garment/garmentMeasure.test.ts` checks `sum` and a dependent reference. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.difference

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`difference` forwards to `declareDifference` in `src/internal/primitives/garment-measure/declareDifference.ts`, which returns `{ type: "difference", left, right }`. It imports only `@automovie/interface` and performs no subtraction or unit check. Geometry evaluates left then right in `src/internal/garment-cut/evaluateFigures.ts` and owns their findings. `evaluates symbolic figure formulas, functions and references in authored order` in `src/primitives/garment/garmentMeasure.test.ts` checks the difference value. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.product

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`product` forwards to `declareProduct` in `src/internal/primitives/garment-measure/declareProduct.ts`, which returns `{ type: "product", values }`. It imports only `@automovie/interface` and performs no multiplication or validation. Geometry multiplies terms in written order in `src/internal/garment-cut/evaluateFigures.ts`. `evaluates symbolic figure formulas, functions and references in authored order` in `src/primitives/garment/garmentMeasure.test.ts` checks the product and a figure reference. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.quotient

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`quotient` forwards to `declareQuotient` in `src/internal/primitives/garment-measure/declareQuotient.ts`, which returns `{ type: "quotient", numerator, denominator }`. It imports only `@automovie/interface` and performs no division or zero check. Geometry evaluates the operands and reports a zero divisor in `src/internal/garment-cut/evaluateFigures.ts`. `evaluates symbolic figure formulas, functions and references in authored order` in `src/primitives/garment/garmentMeasure.test.ts` checks the quotient value. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.power

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`power` forwards to `declarePower` in `src/internal/primitives/garment-measure/declarePower.ts`, which returns `{ type: "power", left, right }`. It imports only `@automovie/interface` and performs no exponentiation or domain check. Geometry evaluates left then right and owns the power result and domain findings in `src/internal/garment-cut/evaluateFigures.ts`. `evaluates symbolic figure formulas, functions and references in authored order` in `src/primitives/garment/garmentMeasure.test.ts` checks a power value. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.least

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`least` forwards to `declareLeast` in `src/internal/primitives/garment-measure/declareLeast.ts`, which returns `{ type: "least", values }`. It imports only `@automovie/interface` and performs no comparison. Geometry selects the least term in written order in `src/internal/garment-cut/evaluateFigures.ts`. `evaluates symbolic figure formulas, functions and references in authored order` in `src/primitives/garment/garmentMeasure.test.ts` checks a mixed ordered list. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.most

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`most` forwards to `declareMost` in `src/internal/primitives/garment-measure/declareMost.ts`, which returns `{ type: "most", values }`. It imports only `@automovie/interface` and performs no comparison. Geometry selects the greatest term in written order in `src/internal/garment-cut/evaluateFigures.ts`. `evaluates symbolic figure formulas, functions and references in authored order` in `src/primitives/garment/garmentMeasure.test.ts` checks a mixed ordered list. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.leastBy

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`leastBy` forwards to `declareLeastBy` in `src/internal/primitives/garment-measure/declareLeastBy.ts`, which returns `{ type: "leastBy", values }` with each candidate unchanged. It imports only `@automovie/interface` and performs no key comparison or tie resolution. Geometry owns candidate selection and tie findings in `src/internal/garment-cut/evaluateFigures.ts`. `evaluates symbolic figure formulas, functions and references in authored order` in `src/primitives/garment/garmentMeasure.test.ts` checks a unique least key. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.tan

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`tan` forwards to `declareTan` in `src/internal/primitives/garment-measure/declareTan.ts`, which returns `{ type: "tan", degrees }`. It imports only `@automovie/interface` and performs no trigonometry. Geometry reads the angle and reports its domain in `src/internal/garment-cut/evaluateFigures.ts`. `evaluates symbolic figure formulas, functions and references in authored order` in `src/primitives/garment/garmentMeasure.test.ts` checks the tangent of forty five degrees. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.sin

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`sin` forwards to `declareSin` in `src/internal/primitives/garment-measure/declareSin.ts`, which returns `{ type: "sin", degrees }`. It imports only `@automovie/interface` and performs no trigonometry. Geometry evaluates the sine in degrees in `src/internal/garment-cut/evaluateFigures.ts`. `evaluates symbolic figure formulas, functions and references in authored order` in `src/primitives/garment/garmentMeasure.test.ts` checks thirty degrees. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.cos

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`cos` forwards to `declareCos` in `src/internal/primitives/garment-measure/declareCos.ts`, which returns `{ type: "cos", degrees }`. It imports only `@automovie/interface` and performs no trigonometry. Geometry evaluates the cosine in degrees in `src/internal/garment-cut/evaluateFigures.ts`. `evaluates symbolic figure formulas, functions and references in authored order` in `src/primitives/garment/garmentMeasure.test.ts` checks sixty degrees. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.asin

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`asin` forwards to `declareAsin` in `src/internal/primitives/garment-measure/declareAsin.ts`, which returns `{ type: "asin", of }`. It imports only `@automovie/interface` and performs no inverse trigonometry or domain check. Geometry owns the degree result and domain finding in `src/internal/garment-cut/evaluateFigures.ts`. `evaluates symbolic figure formulas, functions and references in authored order` in `src/primitives/garment/garmentMeasure.test.ts` checks one half. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.acos

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`acos` forwards to `declareAcos` in `src/internal/primitives/garment-measure/declareAcos.ts`, which returns `{ type: "acos", of }`. It imports only `@automovie/interface` and performs no inverse trigonometry or domain check. Geometry owns the degree result and domain finding in `src/internal/garment-cut/evaluateFigures.ts`. `evaluates symbolic figure formulas, functions and references in authored order` in `src/primitives/garment/garmentMeasure.test.ts` checks one half. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.atan

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`atan` forwards to `declareAtan` in `src/internal/primitives/garment-measure/declareAtan.ts`, which returns `{ type: "atan", of }`. It imports only `@automovie/interface` and performs no inverse trigonometry. Geometry owns the degree result in `src/internal/garment-cut/evaluateFigures.ts`. `evaluates symbolic figure formulas, functions and references in authored order` in `src/primitives/garment/garmentMeasure.test.ts` checks one. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.sqrt

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`sqrt` forwards to `declareSqrt` in `src/internal/primitives/garment-measure/declareSqrt.ts`, which returns `{ type: "sqrt", of }`. It imports only `@automovie/interface` and performs no root or domain check. Geometry owns the root and negative operand finding in `src/internal/garment-cut/evaluateFigures.ts`. `evaluates symbolic figure formulas, functions and references in authored order` in `src/primitives/garment/garmentMeasure.test.ts` checks the square root of sixteen hundredths. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.cbrt

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`cbrt` forwards to `declareCbrt` in `src/internal/primitives/garment-measure/declareCbrt.ts`, which returns `{ type: "cbrt", of }`. It imports only `@automovie/interface` and performs no root. Geometry owns the cube root in `src/internal/garment-cut/evaluateFigures.ts`. `evaluates symbolic figure formulas, functions and references in authored order` in `src/primitives/garment/garmentMeasure.test.ts` checks the cube root of twenty seven thousandths. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.ln

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`ln` forwards to `declareLn` in `src/internal/primitives/garment-measure/declareLn.ts`, which returns `{ type: "ln", of }`. It imports only `@automovie/interface` and performs no logarithm or domain check. Geometry owns the logarithm and nonpositive operand finding in `src/internal/garment-cut/evaluateFigures.ts`. `evaluates symbolic figure formulas, functions and references in authored order` in `src/primitives/garment/garmentMeasure.test.ts` checks the natural logarithm of an exponential. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.exp

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`exp` forwards to `declareExp` in `src/internal/primitives/garment-measure/declareExp.ts`, which returns `{ type: "exp", of }`. It imports only `@automovie/interface` and performs no exponentiation. Geometry owns the exponential and range finding in `src/internal/garment-cut/evaluateFigures.ts`. `evaluates symbolic figure formulas, functions and references in authored order` in `src/primitives/garment/garmentMeasure.test.ts` checks the exponential of zero. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentMeasure.ts#AutoMovieArchetypeGarmentMeasure.floor

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`floor` forwards to `declareFloor` in `src/internal/primitives/garment-measure/declareFloor.ts`, which returns `{ type: "floor", of }`. It imports only `@automovie/interface` and performs no rounding. Geometry owns the floor operation in `src/internal/garment-cut/evaluateFigures.ts`. `evaluates symbolic figure formulas, functions and references in authored order` in `src/primitives/garment/garmentMeasure.test.ts` checks two and three quarters. The case is written and has not run on this revision; independent review and CI remain outstanding.

- satisfied: true

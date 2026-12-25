# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.add

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`add`, `addBernsteinVector`, `elevateBernsteinVector`, `elevateBernsteinScalar`, `engineCurveMath64/add`, `scale`, `clone`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `add` (src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts:104) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`add`, `addBernsteinVector`, `elevateBernsteinVector`, `elevateBernsteinScalar`, `engineCurveMath64/add`, `scale`, `clone`) was read in full. Method: degree elevation and componentwise linear combination in the Bernstein basis by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts, 'preserves polynomial identities across scales, signs, and axes, and shows edge/refusal cases', evaluates `add` across scales `1e-3`, `1`, `1e3`, mixed signs and all 3 axes through the public namespace against pointwise `value` evaluation; the sum always exists for nonempty coefficient lists.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.addS

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`addS`, `addBernsteinScalar`, `elevateBernsteinScalar`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `addS` (src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts:112) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`addS`, `addBernsteinScalar`, `elevateBernsteinScalar`) was read in full. Method: the defining identities of the Bernstein basis (binomial coefficient, derivative, degree elevation, product and sum). It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts, 'preserves polynomial identities across scales, signs, and axes, and shows edge/refusal cases', evaluates `addS` across scales `1e-3`, `1`, `1e3` and mixed signs through the public namespace against pointwise `scalar` evaluation; the sum always exists for nonempty coefficient lists.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.choose

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`choose`, `binomialCoefficient`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `choose` (src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts:37) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`choose`, `binomialCoefficient`) was read in full. Method: the defining identities of the Bernstein basis (binomial coefficient, derivative, degree elevation, product and sum). It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts, 'evaluates scalar and vector polynomials through quartic degree and copies endpoints', checks `choose` at interior and boundary indices (`k = 0`, `k = n`, `0 < k < n`) through the public namespace; binomial coefficients always exist for integer arguments.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.dScalar

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`dScalar`, `differentiateBernsteinScalar`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `dScalar` (src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts:69) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`dScalar`, `differentiateBernsteinScalar`) was read in full. Method: the defining identities of the Bernstein basis (binomial coefficient, derivative, degree elevation, product and sum). It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts, 'differentiates and elevates scalar and vector coefficients without changing the curve', checks `dScalar` on quadratic, scaled, and constant polynomials through the public namespace, including the constant-curve `[0]` degenerate result.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.elevate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`elevate`, `elevateBernsteinVector`, `elevateBernsteinScalar`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `elevate` (src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts:83) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`elevate`, `elevateBernsteinVector`, `elevateBernsteinScalar`) was read in full. Method: the defining identities of the Bernstein basis (binomial coefficient, derivative, degree elevation, product and sum). It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts, 'preserves polynomial identities across scales, signs, and axes, and shows edge/refusal cases', verifies `elevate` preserves pointwise values across scales `1e-3`, `1`, `1e3`, signs and all 3 axes through the public namespace, and throws when degree reduction is requested.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.elevateScalar

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`elevateScalar`, `elevateBernsteinScalar`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `elevateScalar` (src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts:76) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`elevateScalar`, `elevateBernsteinScalar`) was read in full. Method: the defining identities of the Bernstein basis (binomial coefficient, derivative, degree elevation, product and sum). It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts, 'preserves polynomial identities across scales, signs, and axes, and shows edge/refusal cases' and 'differentiates and elevates scalar and vector coefficients without changing the curve', verify `elevateScalar` across scales `1e-3`, `1`, `1e3`, mixed signs, same-degree identity, and degree-reduction refusal through the public namespace.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.product

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`product`, `multiplyBernsteinScalar`, `binomialCoefficient`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `product` (src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts:90) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`product`, `multiplyBernsteinScalar`, `binomialCoefficient`) was read in full. Method: the defining identities of the Bernstein basis (binomial coefficient, derivative, degree elevation, product and sum). It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts, 'preserves polynomial identities across scales, signs, and axes, and shows edge/refusal cases', verifies `product` matches pointwise multiplication across scales `1e-3`, `1`, `1e3` and mixed signs through the public namespace; the product always exists for nonempty coefficient lists.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.productV

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`productV`, `multiplyBernsteinVector`, `multiplyBernsteinScalar`, `binomialCoefficient`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `productV` (src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts:97) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`productV`, `multiplyBernsteinVector`, `multiplyBernsteinScalar`, `binomialCoefficient`) was read in full. Method: the defining identities of the Bernstein basis (binomial coefficient, derivative, degree elevation, product and sum). It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts, 'preserves polynomial identities across scales, signs, and axes, and shows edge/refusal cases', verifies `productV` matches pointwise scalar-vector multiplication across scales `1e-3`, `1`, `1e3`, mixed signs and all 3 axes through the public namespace; the product always exists for nonempty coefficient lists.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.scalar

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`scalar`, `evaluateBernsteinScalar`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `scalar` (src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts:44) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`scalar`, `evaluateBernsteinScalar`) was read in full. Method: de Casteljau's algorithm (`src/internal/bernstein-polynomials/evaluateBernsteinScalar.ts`, citing Farin *Curves and Surfaces for CAGD* 5th ed. ch. 4), with the nonempty coefficient precondition and empty-list `undefined` result stated on both internal and public comments.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts, 'evaluates scalar and vector polynomials through quartic degree and copies endpoints' and 'preserves polynomial identities across scales, signs, and axes, and shows edge/refusal cases', exercise `scalar` through degree 5 across scales `1e-3`, `1`, `1e3` and mixed signs through the public namespace, and verify the empty-list `undefined` no-value case.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.scale

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`scale`, `scaleBernsteinVector`, `scale`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `scale` (src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts:123) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`scale`, `scaleBernsteinVector`, `scale`) was read in full. Method: the defining identities of the Bernstein basis (binomial coefficient, derivative, degree elevation, product and sum). It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts, 'preserves polynomial identities across scales, signs, and axes, and shows edge/refusal cases', verifies `scale` matches pointwise scaling across scales `1e-3`, `1`, `1e3`, negative factors and all 3 axes through the public namespace; the scaled polynomial always exists.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.tangent

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`tangent`, `differentiateBernsteinVector`, `engineCurveMath64/sub`, `scale`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `tangent` (src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts:62) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`tangent`, `differentiateBernsteinVector`, `engineCurveMath64/sub`, `scale`) was read in full. Method: first forward difference scaled by degree (`n * (P_{i+1} - P_i)`) in the Bernstein basis by definition, returning `[]` for constant or empty input. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts, 'differentiates and elevates scalar and vector coefficients without changing the curve' and 'preserves polynomial identities across scales, signs, and axes, and shows edge/refusal cases', verify `tangent` with unit and non-unit scale factors through the public namespace and confirm the constant-curve empty `[]` result.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.value

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`value`, `evaluateBernsteinVector`, `engineCurveMath64/clone`, `mix`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `value` (src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts:51) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`value`, `evaluateBernsteinVector`, `engineCurveMath64/clone`, `mix`) was read in full. Method: de Casteljau's algorithm (`mix` convex combinations with exact endpoint copies at `t = 0` and `t = 1`), holding no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts, 'evaluates scalar and vector polynomials through quartic degree and copies endpoints' and 'preserves polynomial identities across scales, signs, and axes, and shows edge/refusal cases', exercise `value` through degree 5 across scales `1e-3`, `1`, `1e3`, mixed signs, all 3 axes, and non-aliasing endpoint copies through the public namespace.

- satisfied: true

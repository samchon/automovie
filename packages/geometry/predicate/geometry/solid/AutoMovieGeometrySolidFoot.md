# src/geometry/solid/AutoMovieGeometrySolidFoot.ts#AutoMovieGeometrySolidFoot.of

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`of`, `solidFootOf`, `solidDomainJet`, `solidDomainContains`, `AutoMovieGeometrySolidVector.*`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `of` (src/geometry/solid/AutoMovieGeometrySolidFoot.ts:42) is decided solely by the supplied surface, world point, chart guess and tangential tolerance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`of`, `solidFootOf`, `solidDomainJet`, `solidDomainContains`, `AutoMovieGeometrySolidVector.*`) was read in full. Method: local Newton optimization on `|S(u, v) - q|^2 / 2` with Gauss-Newton fallback when the full Hessian is not positive definite, linearized step-length cap `max(|r|, tolerance)`, up to `20` domain-containment halvings and `SOLID_FOOT_STEPS = 60` iteration cap. Non-finite inputs, negative tolerance, vanishing derivatives, singular metric or non-convergence return `null`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidOperations.test.ts` across unrelated scales (`0.5`, `4`) and rotated 3D planes, plus `null` refusals for `NaN` tolerance, negative tolerance and `NaN` query points.

- satisfied: true

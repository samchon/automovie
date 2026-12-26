# src/geometry/solid/AutoMovieGeometrySolidBlend.ts#AutoMovieGeometrySolidBlend.basis

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`basis`, `solidBlendBasis`, `quinticHermiteBasis`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `basis` (src/geometry/solid/AutoMovieGeometrySolidBlend.ts:50) is decided solely by its scalar share argument `t` and the polynomial coefficients of the quintic Hermite basis.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`basis`, `solidBlendBasis`, `quinticHermiteBasis`) was read in full. Method: evaluation of the degree-5 quintic Hermite basis polynomials and their first two derivatives (`quinticHermiteBasis`, E. Hartmann 2001). All numeric constants (`60`, `180`, `120`, `36`, etc.) are exact integer derivatives of the canonical quintic Hermite monomials on `[0, 1]`, with no heuristic tolerances or iteration caps.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidBlend.test.ts` (partition of unity, Kronecker-delta endpoint values and derivatives at `t = 0, 1`, interior shares, and extrapolation past `[0, 1]`).

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidBlend.ts#AutoMovieGeometrySolidBlend.jet

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`jet`, `solidBlendJet`, `solidBlendBasis`, `quinticHermiteBasis`, `AutoMovieGeometrySolidVector.combine`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `jet` (src/geometry/solid/AutoMovieGeometrySolidBlend.ts:34) is decided solely by its supplied cross-jet endpoints and scalar share `w`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`jet`, `solidBlendJet`, `solidBlendBasis`, `quinticHermiteBasis`, `AutoMovieGeometrySolidVector.combine`) was read in full. Method: linear combination of start/end position, first and second cross derivatives with the quintic Hermite basis and its first two derivatives (E. Hartmann 2001). Constants `0..5` index the six Hermite weights and the integer monomial coefficients of `quinticHermiteBasis`, with no heuristic tolerances or iteration limits.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidBlend.test.ts` across unrelated scales (`0.25`, `1`, `12`) and rotated 3D coordinate frames, confirming exact endpoint 2-jet interpolation and finite interior evaluation.

- satisfied: true

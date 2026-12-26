# src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts#AutoMovieGeometryBernsteinSubdivision64.restrict

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`restrict`, `restrictBernsteinVector`, `splitBernsteinVector`, `clone`, `mix`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `restrict` (src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts:44) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`restrict`, `restrictBernsteinVector`, `splitBernsteinVector`, `clone`, `mix`) was read in full. Method: two-step de Casteljau subdivision (`splitBernsteinVector` at `a`, then at `(b - a) / (1 - a)` on the right half; Farin *Curves and Surfaces for CAGD*) restricting a vector Bernstein polynomial from `[0, 1]` to `[a, b]` with domain guard `!(0 <= a && a < b && b <= 1)` rejecting out-of-range, reversed, and `NaN` bounds. It holds no constant beyond `0` and `1`, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts, 'splits, restricts and trisects vector and scalar Bernstein polynomials across scales', calls `restrict` through the public namespace across scales `1e-2`, `1`, `1e2`, checks reparameterized evaluation parity, and verifies thrown refusal on out-of-range, equal, reversed, and `NaN` bounds.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts#AutoMovieGeometryBernsteinSubdivision64.restrictS

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`restrictS`, `restrictBernsteinScalar`, `restrictBernsteinVector`, `splitBernsteinVector`, `clone`, `mix`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `restrictS` (src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts:55) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`restrictS`, `restrictBernsteinScalar`, `restrictBernsteinVector`, `splitBernsteinVector`, `clone`, `mix`) was read in full. Method: embeds scalar Bernstein coefficients into the x-channel of 3D vectors and applies `restrictBernsteinVector` (two-step de Casteljau subdivision; Farin *Curves and Surfaces for CAGD*), rejecting bounds outside `0 <= a < b <= 1` including `NaN`. It holds no constant beyond `0` and `1`, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts, 'splits, restricts and trisects vector and scalar Bernstein polynomials across scales', calls `restrictS` through the public namespace across scales `1e-2`, `1`, `1e2`, verifies reparameterized scalar parity, and verifies thrown refusal on invalid and `NaN` bounds.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts#AutoMovieGeometryBernsteinSubdivision64.split

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`split`, `splitBernsteinVector`, `clone`, `mix`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `split` (src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts:27) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`split`, `splitBernsteinVector`, `clone`, `mix`) was read in full. Method: de Casteljau subdivision of a 3D Bernstein polynomial at `t` (Farin *Curves and Surfaces for CAGD*), with exact `t === 0` and `t === 1` endpoint short-circuits returning degenerate constant left/right halves. It holds no constant beyond `0` and `1`, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts, 'splits, restricts and trisects vector and scalar Bernstein polynomials across scales', calls `split` through the public namespace across scales `1e-2`, `1`, `1e2` and verifies exact shared split point and reparameterized evaluation agreement; `split` always returns a left/right pair.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts#AutoMovieGeometryBernsteinSubdivision64.splitS

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`splitS`, `splitBernsteinScalar`, `splitBernsteinVector`, `clone`, `mix`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `splitS` (src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts:34) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`splitS`, `splitBernsteinScalar`, `splitBernsteinVector`, `clone`, `mix`) was read in full. Method: embeds scalar Bernstein coefficients into the x-channel of 3D vectors and applies de Casteljau subdivision `splitBernsteinVector` (Farin *Curves and Surfaces for CAGD*). It holds no constant beyond `0` and `1`, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts, 'splits, restricts and trisects vector and scalar Bernstein polynomials across scales', calls `splitS` through the public namespace across scales `1e-2`, `1`, `1e2` at interior `0.35` and exact endpoints `0` and `1`, verifying exact endpoint identities and reparameterized scalar parity.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts#AutoMovieGeometryBernsteinSubdivision64.thirds

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`thirds`, `thirdBernsteinVector`, `splitBernsteinVector`, `clone`, `mix`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `thirds` (src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts:63) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`thirds`, `thirdBernsteinVector`, `splitBernsteinVector`, `clone`, `mix`) was read in full. Method: uniform trisection by two de Casteljau splits (Farin *Curves and Surfaces for CAGD*) — first at `1 / 3`, then splitting the remaining `[1/3, 1]` piece at its midpoint `0.5` (`src/internal/bernstein-polynomials/thirdBernsteinVector.ts:15`). The numerals `1 / 3` and `0.5` are exact uniform-trisection parameters; there is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts, 'splits, restricts and trisects vector and scalar Bernstein polynomials across scales', calls `thirds` through the public namespace across scales `1e-2`, `1`, `1e2` and verifies three contiguous pieces sharing exact join control points.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts#AutoMovieGeometryBernsteinSubdivision64.thirdsS

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`thirdsS`, `thirdBernsteinScalar`, `thirdBernsteinVector`, `splitBernsteinVector`, `clone`, `mix`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `thirdsS` (src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts:69) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`thirdsS`, `thirdBernsteinScalar`, `thirdBernsteinVector`, `splitBernsteinVector`, `clone`, `mix`) was read in full. Method: embeds scalar Bernstein coefficients into the x-channel of 3D vectors and applies `thirdBernsteinVector` (de Casteljau splits at `1 / 3` and midpoint `0.5`; Farin *Curves and Surfaces for CAGD*). There is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts, 'splits, restricts and trisects vector and scalar Bernstein polynomials across scales', calls `thirdsS` through the public namespace across scales `1e-2`, `1`, `1e2` and verifies three scalar pieces matching the original polynomial at midpoint `0.5`.

- satisfied: true

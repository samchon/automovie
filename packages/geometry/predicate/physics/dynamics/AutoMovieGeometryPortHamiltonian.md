# src/physics/dynamics/AutoMovieGeometryPortHamiltonian.ts#AutoMovieGeometryPortHamiltonian.rate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/physics/dynamics/AutoMovieGeometryPortHamiltonian.ts` forwards a supplied gradient g, dense operators J and R, and mapped input U to `src/internal/port-hamiltonian/portRate.ts`. The public caller receives instantaneous state rates. The same row calculation applies to electrical and mechanical coordinates. The caller supplies consistent units, a skew J and symmetric positive semidefinite R for the energy law. No model, integrator or default motion path is involved.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. `portRate` checks the lengths of J, R and U in that order against n², n² and n for n gradient entries. It returns all mismatches before reading any entry. A successful call computes only n rates. Shape and mass work is zero.
- Shape construction: Inapplicable because the inputs are numerical arrays with no vertices or faces.
- Spatial queries: Inapplicable because state order fixes every dependency without a search.
- Coupling: Applied. Row i sums (Jij - Rij) gj in increasing j and adds Ui last. This gives n² differences, n² products and n² + n additions. Materializing the difference first in identical arithmetic needs another n² stored entries and n² subsequent loads. Direct evaluation uses n output slots and constant extra space.
- Numerical decisions: Applied. `src/internal/binary64/overflowsBinary64.ts` detects an infinite difference before multiplication and an infinite running sum before another product can oppose it. Each product enters a finite partial sum, so product overflow persists. `rateOverflow.ts` reports the first failing row including final input addition. No geometric sign tests apply.
- Approximation: Direct binary64 evaluation. For finite scaled inputs without underflow or overflow, each term passes through at most n + 3 roundings including the final input addition. With unit roundoff u and k = n + 3, ku < 1, the absolute row error is at most ku/(1 - ku) times the sum of absolute exact products and absolute input. The materialized method has the same bound. In real arithmetic g transpose J g vanishes by skew symmetry, leaving input power minus g transpose R g. Explicit energy dependence on time contributes separately. No time step stability follows.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`portRate` consumes each operator entry once and directly returns a fresh Float64Array. Its gradient, operator and input reads belong to the current call. Edits and undo therefore use fresh values and the same ordered dimension and overflow checks. Nothing survives to invalidate. A prepared operator would add a quadratic table and require a separate lifetime across calls for one requested product.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPortHamiltonian.ts#AutoMovieGeometryPortHamiltonian.canonical

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/physics/dynamics/AutoMovieGeometryPortHamiltonian.ts` passes the ordered energy derivatives, damping and force to `src/internal/port-hamiltonian/canonicalRate.ts`. A conjugate pair can represent position and momentum or charge and flux linkage. The caller owns the energy, state and time evolution. Geometry returns the two instantaneous rates without constructing a body or selecting a motion.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. `canonicalRate` reads one gradient pair after accepting damping and returns two rates. Negative damping gives one finding at damping and no live evaluation. No mass, shape or energy calculation is needed.
- Shape construction: Inapplicable because neither state component requires a mesh.
- Spatial queries: Inapplicable because the two components are supplied in conjugate order.
- Coupling: Applied. For gradient (a,b), the upper skew entry gives speed b and the lower gives -a. Damping c and force F act only on momentum, giving -a - cb + F. The dot product with the gradient reduces to bF - cb². One product and two additions or subtractions replace the four products, four coefficient differences and six additions in `portRate.ts` at n = 2. Multiplication by zero and unit coefficients contributes no precision on scaled finite inputs.
- Numerical decisions: Applied. With finite a and F an overflowing product or subtraction remains infinite through the final addition. `src/internal/binary64/overflowsBinary64.ts` detects it and `rateOverflow.ts` identifies momentum at row 1. No exact sign predicate is needed for a direct comparison of supplied damping against zero.
- Approximation: The first component is copied. Without underflow or overflow the second has absolute error at most 3u/(1 - 3u) times |a| + |cb| + |F|, where u is binary64 unit roundoff and the factor multiplies the entire sum. The dense specialization has the same three potentially inexact operations. Zero signs may differ. Continuous energy balance gives no guarantee about discrete integration.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`canonicalRate` uses the two gradient entries directly and allocates only the two result entries for successful numerical output. It builds no matrices. Each invocation reads current damping and force, including after a rejected call, edit or undo. No state or diagnostic cache crosses calls.

- satisfied: true

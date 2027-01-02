# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.add

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`add` forwards two triples to `src/internal/vectors/tuple3/add.ts#add`, returning a fresh vector sum in the caller's units. It owns shared triple arithmetic in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the sum triple is requested; three additions.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; direct arithmetic.
- Coupling: None; inputs are read without mutation and result is fresh.
- Numerical decisions: Binary64 componentwise addition.
- Approximation: None beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh tuple per call, no cache.
- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.sub

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`sub` forwards two triples to `src/internal/vectors/tuple3/sub.ts#sub`, returning a fresh difference vector. It owns shared triple subtraction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the difference triple is requested; three subtractions.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; direct arithmetic.
- Coupling: None; no mutation.
- Numerical decisions: Binary64 componentwise subtraction.
- Approximation: None beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh tuple per call.
- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.scale

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`scale` forwards a vector and scalar to `src/internal/vectors/tuple3/scale.ts#scale`, returning the scaled fresh triple. It owns shared vector scaling in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the scaled triple is requested; three multiplications.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; direct arithmetic.
- Coupling: None; no mutation.
- Numerical decisions: Binary64 componentwise multiplication.
- Approximation: None beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh tuple per call.
- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.combine

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`combine` forwards weight/vector pairs to `src/internal/vectors/tuple3/combine.ts#combine`, returning `sum_i k_i a_i` or the zero vector for no terms. It owns shared weighted-sum vector algebra in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One weighted-sum triple is requested; linear work over the term list.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; direct accumulation.
- Coupling: All terms contribute to a single accumulator shared across components; zero-term identity is explicit.
- Numerical decisions: Binary64 multiply/accumulate in term order in `combine.ts`.
- Approximation: None beyond binary64 accumulation rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh tuple per call, no cache.
- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.dot

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`dot` forwards two triples to `src/internal/vectors/tuple3/dot.ts#dot`, returning their dot product. It owns shared dot arithmetic in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the scalar dot product is requested; three products plus sums.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; direct arithmetic.
- Coupling: None; component products combine into one scalar.
- Numerical decisions: Binary64 formula in `dot.ts`.
- Approximation: None beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.cross

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`cross` forwards two triples to `src/internal/vectors/tuple3/cross.ts#cross`, returning a fresh cross-product triple. It owns shared cross arithmetic in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the cross-product triple is requested; six products and differences.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; direct arithmetic.
- Coupling: Component formulas share inputs consistently and produce a fresh tuple.
- Numerical decisions: Binary64 cross formula in `cross.ts`.
- Approximation: None beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh tuple per call.
- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.rotate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`rotate` forwards vector, unit axis and angle to `src/internal/vectors/tuple3/rotate.ts#rotate`, evaluating Rodrigues' formula. It owns shared axis-angle vector rotation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One rotated triple is requested; dot, cross and several scalar products are combined.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; direct formula.
- Coupling: The vector's parallel component (unchanged) and perpendicular rotation are coupled through the Rodrigues terms; a vector along the axis is unchanged.
- Numerical decisions: Binary64 Rodrigues formula in `rotate.ts` using supplied `axis` (assumed unit) and radians.
- Approximation: Exact Rodrigues rotation evaluated in binary64; no approximation beyond rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh tuple per call, no cache.
- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.sum

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`sum` forwards zero or more triples to `src/internal/vectors/tuple3/sum.ts#sum`, returning their sum or the zero vector for none. It owns shared variadic vector summation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One sum triple is requested; linear in number of vectors.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; direct accumulation.
- Coupling: Components accumulate consistently across inputs; zero-vector identity explicit.
- Numerical decisions: Binary64 sequential additions.
- Approximation: None beyond binary64 accumulation rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh tuple per call.
- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.distance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`distance` forwards two points to `src/internal/vectors/tuple3/distance.ts#distance`, returning `|a-b|`. It owns shared point distance measurement in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the Euclidean distance is requested; one difference and norm evaluation.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; direct distance arithmetic.
- Coupling: Distance uses the shared norm implementation so scale-safe behavior matches `norm`.
- Numerical decisions: Binary64 difference and scale-safe norm in `distance.ts`.
- Approximation: Exact Euclidean distance in binary64; no approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.norm

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`norm` forwards a triple to `src/internal/vectors/tuple3/norm.ts#norm`, returning its Euclidean length. It owns shared vector norm measurement in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the scalar norm is requested; three squares/sum/sqrt or scaled equivalent.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; direct norm arithmetic.
- Coupling: None beyond component combination.
- Numerical decisions: Binary64 scale-safe norm handling in `norm.ts`.
- Approximation: Exact norm of the supplied components in binary64.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.unit

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`unit` forwards a triple to `src/internal/vectors/tuple3/unit.ts#unit`, returning the unit direction or `null` for the zero vector, including vectors whose length exceeds binary64. It owns shared vector normalization in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the unit vector/none is requested; one safe norm and scaling.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; direct normalization.
- Coupling: Zero detection and scaling are coupled through a scale-safe norm path so huge finite vectors still normalize.
- Numerical decisions: Binary64 scale-safe normalization in `unit.ts`; zero returns null.
- Approximation: Exact unit direction in binary64; no approximation beyond rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh tuple per call.
- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.prepareSolve3

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareSolve3` forwards three columns to `src/internal/vectors/tuple3/prepareSolve3.ts#prepareSolve3`, returning a reusable right-hand-side solver or null under the determinant rounding bound; it copies the columns. It owns shared 3x3 linear-solve preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests a solver for fixed columns; Cramer determinant/cofactors are prepared once, with power-of-two row/column scaling when very large/small.
- Shape construction: Inapplicable; linear-algebra preparation, no geometry.
- Spatial queries: Inapplicable; linear solve rather than spatial search.
- Coupling: Columns, determinant rounding bound and scaling are coupled; null is returned when the determinant is no larger than its own rounding (caller decides meaning).
- Numerical decisions: Deterministic binary64 Cramer's rule with power-of-two equilibration; null rather than claiming exact rank/solution error.
- Approximation: Null threshold is a rounding bound, not an exact rank certificate; it is explicitly documented and the returned solver uses the same certified-inequality basis.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned solver owns its copied columns and reused scalar coefficients for repeated right-hand sides; no global/hidden cache exists.
- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.solve3

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`solve3` forwards three columns and a right-hand side to `src/internal/vectors/tuple3/solve3.ts#solve3`, returning `x` by Cramer's rule or null when the determinant is no greater than its own rounding. It owns shared 3x3 linear solves in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One solution triple or null is requested; Cramer determinants with power-of-two scaling for extreme rows/columns.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; direct linear solve.
- Coupling: Column lengths determine the determinant rounding tolerance; columns coplanar or too near it return null.
- Numerical decisions: Binary64 Cramer's rule plus equilibration in `solve3.ts`; null bound is derived from columns' lengths.
- Approximation: No approximate solution is returned; unresolved/coplanar systems return null for caller disposition.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache. Repeated solves use `prepareSolve3` explicitly.
- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.solve2

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`solve2` forwards four matrix entries and a right-hand side to `src/internal/vectors/tuple3/solve2.ts#solve2`, returning the 2x2 solution by Cramer's rule or null when the determinant is no greater than its rounding from `|ad|+|bc|`. It owns shared 2x2 linear solves in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One pair or null is requested; constant-size 2x2 solve.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; direct linear solve.
- Coupling: Determinant and right-hand-side numerators are coupled; zero/tiny determinant returns null per the stated bound.
- Numerical decisions: Binary64 Cramer arithmetic in `solve2.ts` with determinant rounding bound.
- Approximation: No approximate solution; unresolved determinant yields null.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/calculus/AutoMovieGeometryMonotoneInverse.ts#AutoMovieGeometryMonotoneInverse.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

In `src/math/calculus/AutoMovieGeometryMonotoneInverse.ts`, `prepare` delegates to `src/internal/interpolation/prepareMonotoneInverse.ts`. Geometry owns scalar interpolation. Callers supply one sampled branch, such as pressure against valve opening, and choose its units and resolution. The reader solves for the input of the declared polyline. It makes no assumptions about the mechanism or a law between measured samples.

The implementation reports a short table before processing both columns of every row in input order. Each axis takes its direction from the first strict adjacent step. A duplicate or reversal fails that axis at the offending row. An unrepresentable coordinate fails at its own location and excludes comparisons involving it. Any failure withholds the reader. A query outside the closed output range returns one finding and no input.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. `prepareMonotoneInverse` reads two coordinates per row. Its reader searches only the outputs and reads one input at a knot or two in the chosen interval. No derivative, mass or mesh enters this scalar query.
- Shape construction: Reviewed and inapplicable. The caller supplies the knots. The operation generates no surface or topology.
- Spatial queries: Reviewed and inapplicable to spatial indexes. In `read`, strict order makes each midpoint comparison exclude the opposite half unless the knot matches exactly. For n samples the remaining index span at most halves rounded up, giving at most ceil(log2(n−1)) midpoint probes, then two endpoint checks. For n ≥ 8 an ordered scan to the final segment needs n−1 segment comparisons, exceeding that bound at the same accuracy.
- Coupling: Reviewed and applied. Each pair supplies both axes. Strict ordering excludes a vertical segment, a plateau or a second solution. On the one selected segment the affine equation has a closed form, so no iterative stopping rule is needed.
- Numerical decisions: Reviewed and applied. Comparisons use stored binary64 values directly, with equal signed zeros constituting a tie. At a knot the stored input retains its sign. For an interior target, `src/internal/binary64/finiteBinary64Grid.ts` represents the two outputs, target, two inputs and one on a common grid. With integer distances L and R from the lower and upper output, integer inputs A and B in that order, and integer unit U, the answer is (R A + L B) / ((L + R) U). Both weights are positive. The exact convex combination is bounded by the inputs even when their difference would overflow. One call to `src/internal/binary64/binary64Operations/roundDyadicQuotient.ts` rounds the magnitude by quotient and remainder with ties to even. Restoring its sign preserves negative underflow.
- Approximation: Reviewed and applied. The declared segment incurs only final rounding, at most half the spacing of its enclosing binary64 neighbors. For exact samples of a twice differentiable inverse on [a,b] with absolute second derivative bounded by M, the interpolation remainder has magnitude at most M(y−a)(b−y)/2 ≤ M(b−a)²/8. A target perturbation of size e staying on that segment adds at most e times the absolute input span divided by the output span for the table. A caller needing a decision finer than these bounds must resolve it against the original law. This operation receives no such law and refuses extrapolation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepareMonotoneInverse` retains two private Float64Array columns with 16n bytes of coordinate storage. Preparation visits n pairs once. For q queries, the reader avoids (q−1)n source row visits compared with preparing the same relation for each query. Binary search works on nonuniform spacing without a second index. Only interior probes allocate a six-entry exact grid and perform division. No caller buffer, shared cursor or prior answer is needed by `read`. An edit or undo needs a fresh preparation and leaves all earlier readers intact, even if the edit is rejected.

- satisfied: true

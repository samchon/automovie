# Keep the accuracy

## Check an interval

- Check limits at drawn frames. Check between frames only when the picture or interaction could show a miss or the caller requests it.
- Accept an interval only with a certified outward-rounded bound on both sides' motion. Samples can only expose violations. Compare the bound to the limit plus [tolerance](solving.md#tolerance).
- Before taking the tighter of two bounds, prove each covers the queried span, including partial end pieces. Account for normalization and cancellation. Subtracting large prefix sums can erase a short motion.
- Split only where the bound leaves a span undecided or a value jumps. Report an open span as undecided when no finer split is allowed or no interior time is representable.
- Check after the last step that changes the motion, such as retiming or resampling.

## Approximate

Try an [exact algebraic simplification](solving.md#simplify) first. For function approximation, use interpolation to match prescribed samples or fit a formula to minimize error across the domain.

- Split at each jump, event and contact change. Preserve values and rates on both sides.
- Preserve exact event times, order and ownership across cuts. Never interpolate discrete choices or restore events cancelled by shortening an action.
- For a fixed law, fit a polynomial or rational function offline and evaluate it with precomputed coefficients. Consider a Chebyshev basis for polynomials or symbolic regression to search for the formula itself.
- Use least squares to minimize the sum of squared errors or minimax to minimize the largest absolute error. Record the source law, coefficient derivation, valid domain and error.
- Test against the original law at inputs withheld from the fit and on both sides of each boundary. A sample maximum cannot certify a bound. Prove the final result meets the [tolerance](solving.md#tolerance), including rounding.
- Make a conservative decision only if it holds throughout the error interval. Reserve the original law at runtime for unresolved cases and inputs outside the approximation's domain.
- Bound each requested derivative separately. For an inverse, bound how input error affects the answer on the chosen branch. If the branch or bound fails, split the domain or use the original law.
- Add a key inside a piece only where it misses the tolerance. Check the error, extrema and limits on the finished approximation.
- Show that the approximation saves operations over direct evaluation, counting preparation of each piece and calls to the original law.

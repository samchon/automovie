# Keep the accuracy

## Check an interval

- Check limits at drawn frames. Check between frames when a miss could affect the picture, an interaction or a required result.
- Use samples to establish values at the requested instants or show a violation. Never certify intervening motion from a sampling schedule alone.
- Certify a span with an outward-rounded bound covering the whole span, including both sides' motion for a pair. Account for jumps and the requested sides of cuts. Apply the allowed tolerance only once.
- Before taking the tighter of two bounds, prove each covers the queried span, including partial end pieces. Account for normalization and cancellation. Never infer zero displacement from equal rounded prefix sums.
- Split only where the bound leaves a span undecided or a value jumps. Report an open span as undecided when no finer split is allowed or no interior time is representable.
- Check after the last step that changes the motion, such as retiming or resampling.

## Approximate

Try [algebraic simplification](solving.md#simplify) first. Interpolate to match prescribed samples or fit a formula across the domain.

- Split at jumps, events, branch boundaries and contact changes. Preserve values and rates on both sides.
- Preserve exact event times, order and ownership across cuts. Never interpolate discrete choices or restore events cancelled by shortening an action.
- For a fixed law, fit a polynomial or rational function offline and precompute its coefficients. Try a Chebyshev basis for polynomials or symbolic regression to find a formula.
- Use least squares to minimize the sum of squared errors or minimax to minimize the largest absolute error. Record the source law, coefficient derivation, valid domain and error.
- Test against the original law at inputs withheld from the fit and on both sides of each boundary. Never certify a bound from a sample maximum. Prove the final result meets the [tolerance](solving.md#tolerance), including rounding.
- Decide from an approximation only when the decision holds throughout the error interval. Evaluate the original law for unresolved cases and inputs outside the fit.
- Bound each requested derivative separately. For an inverse, bound how input error affects the answer on the chosen branch. If the branch or bound fails, split the domain or use the original law.
- Add a key inside a piece only where it misses the tolerance. Check the error, extrema and limits on the finished approximation.
- Show that the approximation saves operations over direct evaluation, counting preparation of each piece and calls to the original law.

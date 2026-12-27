# Keep the accuracy

## Check an interval

- Check a limit at the drawn frames. Check the interval between them only where the picture or an interaction would show the miss, or where the caller asks for it.
- Accept a whole interval only from a certified outward-rounded bound on the motion of both sides, because samples only find a violation. Compare the bound with the limit plus the [tolerance](solving.md#tolerance).
- Split only where the bound leaves a span undecided or a value jumps. Report an open span as undecided when no finer split is allowed or no interior time is representable.
- Check after the last step that changes the motion, such as retiming or resampling.

## Approximate

- Fit a simpler function on each piece of a curve or interpolation table. Split at each jump, event and change of contact. Preserve the values and rates on both sides.
- Preserve exact event times, order and ownership on each side of a cut. Never interpolate a discrete choice or restore an event canceled when an action was cut short.
- Add a key inside a piece only where it misses the tolerance. Check the error, extrema and limits on the finished approximation.

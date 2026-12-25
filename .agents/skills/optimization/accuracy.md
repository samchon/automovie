# Keep the accuracy

## Check an interval

- Check a limit at the drawn frames. Check the interval between them only where the picture or an interaction would show the miss, or where the caller asks for it.
- Accept a whole interval only from a certified outward-rounded bound on the motion of both sides, because samples only find a violation. Compare the bound with the limit plus the [tolerance](solving.md#tolerance).
- Split a span only where that leaves it undecided, or where a value jumps. Report a span that stays open at the finest split as undecided, never as a violation.
- Check after the last step that changes the motion, such as retiming or resampling.

## Approximate

- Add a key to a curve only where it misses the tolerance, and start a new curve at each jump. Check the limits on the finished curve.

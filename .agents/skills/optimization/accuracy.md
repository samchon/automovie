# Keep the accuracy

## Check an interval

- Samples only find a violation. Accept a limit over an interval only from a bound on the whole interval, with the motion of both sides and the rounding error in it.
- Compare the bound with the limit plus the [tolerance](solving.md#tolerance). Split a span only where that leaves it undecided, or where a value jumps.
- Report a span that stays open at the finest split as undecided, never as a violation. Never raise the limit or the tolerance to pass it.
- Check after the last step that changes the motion, such as retiming or resampling.

## Approximate

- Add a key to a curve only where it misses the tolerance, and start a new curve at each jump. Check the limits on the finished curve.

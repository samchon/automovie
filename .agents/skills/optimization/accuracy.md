# Keep the accuracy

## Check an interval

Use samples to find a violation. Accept a limit over an interval only from a bound on the whole interval, such as margins at both ends that add up to at least the total variation of the margin between them.

- Add the motion of both sides and the rounding error. Count each cause once, with its own lever arm.
- Split only the spans whose bound fails, and where a value jumps or its rule changes.
- Report a span that no bound decides at the finest split as undecided, with its interval and bound, and as a violation only once proven. Never widen the limit to pass it.
- Check after the last step that changes the motion, such as composition, retiming or resampling.

## Approximate

- Start from the error the consumer accepts, convert the error of each stage to it and add them.
- Add a key to a fitted curve only where it misses the tolerance, and start a new curve at each jump. Then check the limits of the finished curve over its intervals.
- For a simulation, halve the step until the value the consumer reads changes by less than the tolerance.

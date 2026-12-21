# Keep the accuracy

## Check an interval

Use samples to find a violation. Accept a limit over an interval only from a bound on the whole interval.

Let $m_0,m_1\ge0$ be the margins to the limit at both ends, and $L$ a bound on the total variation of the margin between them. The limit holds over the interval when

```math
L\le m_0+m_1.
```

- Bound the variation by the greatest rate times the duration. For a polynomial, the range of its Bernstein coefficients bounds its value.
- Add the motion of both sides and the rounding error. Count each cause once, with its own lever arm.
- Split only the spans whose bound fails. If the bounds of the two halves add up to more than the bound of the whole, tighten the bound before splitting again.
- Split where a value jumps or its rule changes.
- Report a span that no bound decides at the finest split as undecided, with its interval and bound. Refuse only a proven violation. Never widen the limit to pass it.
- Check after the last step that changes the motion, such as composition, retiming or resampling.

## Approximate

- Start from the error the consumer accepts and convert the error of each stage to it. An angular error $\theta$ in radians moves a point at distance $r$ by at most $r\theta$. Add the errors of all stages.
- To replace a solved value by a curve, solve at the events and between them. Add a key only where the curve misses the tolerance, and start a new curve at each jump. Then check the limits of the finished curve over its intervals.
- For a simulation, halve the step until the value the consumer reads changes by less than the tolerance.

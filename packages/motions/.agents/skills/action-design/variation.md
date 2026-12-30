# Vary a performance

Expose choices specific to the act, such as stride, strike height, tempo or turning point. Vary only what the action leaves open.

Allow draws and tables for every quantity a performer may vary. Choose the type by what the input accepts.

| Input | Type |
| --- | --- |
| A number, including a duration in seconds | `IAutoMovieStagingNumber` |
| Timing that also accepts a distance-dependent duration or an instant reference | `AutoMovieMotionWhen` |

## Characterization

Use `AutoMovieMotionVariation.manner` to set a body's `seed`, table `values` or `shift` over an interval.

Select statements, instants, cycles or groups by ID with `of`. Omit `of` to include all the body's acts in that interval.

For skill, age, fatigue or haste, supply act-specific timings or body-relative shares through tables in `manner.values`. Never add a general skill scalar, a named style branch or a parameter that duplicates the manner.

## Draws

Declare the law, mean, spread and any bound. Leave sampling to the engine. Without a seed, expect the mean and no draw.

Use `per: "body"` for a habit and `per: "occurrence"` for chance.

To vary one moment independently, offset it from its planned instant. Time later moments from the plan so the shifts do not accumulate.

## Required outcomes

Never add goals through a manner. Preserve required events, contacts and goals for every draw and at every display level of detail.

Compare each shifted wish with its original statement. For a statement answer that is `nearest` with a worst second before the report adds opponents, check that the report lists each manner meeting all three conditions.

- Its resolved selection includes the statement, or it omits `of` and the statement names its body.
- The resolved manner itself has a nonzero `shift.time` or a nonzero component of `shift.place`.
- Its scheduled interval overlaps the answer interval, including a shared endpoint.

Check each occurrence separately. When another manner's table value shifts a touch and the first manner's resolved shift is zero, do not require the report to name the first manner solely because the time changed.

Trace indirect effects through the declared dependencies. If a shifted reach moves the start of an unselected touch, check the touch against the new arrival without requiring the touch report to name the manner.

For a free shift without a selected wish, check the body's pose against the unshifted performance.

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

Declare the law, mean, spread and any bound. Leave sampling to the engine. Without a seed, the mean applies and no draw occurs.

Use `per: "body"` for a habit and `per: "occurrence"` for chance.

To vary one moment independently, offset it from its planned instant. Time later moments from the plan so the shifts do not accumulate.

## Required outcomes

A manner adds no goals. Preserve required events, contacts and goals for every draw and at every display level of detail.

Check that the compiler reports each shift against the original statement and names the manner as its cause.

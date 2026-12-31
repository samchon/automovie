# Vary a performance

Expose choices specific to the act and vary only what the action leaves open.

Allow draws and tables for every quantity a performer may vary, choosing the type by what the input accepts.

| Input | Type |
| --- | --- |
| A number, including a duration in seconds | `IAutoMovieStagingNumber` |
| Timing that also accepts a distance-dependent duration or an instant reference | `AutoMovieMotionWhen` |

## Characterization

Use `AutoMovieMotionVariation.manner` to set a body's `seed`, table `values` or `shift` over an interval.

Select statements, instants, cycles or groups by ID with `of`, or omit `of` to include all acts the body participates in during that interval.

For skill, age, fatigue or haste, supply act-specific timings or body-relative shares through tables in `manner.values`. Never add a general skill scalar, a named style branch or a parameter duplicating the manner.

## Draws

Declare law, mean, spread and any bound, leaving sampling to the engine. Without a seed, expect the mean and no draw.

Use `per: "body"` for a habit and `per: "occurrence"` for chance.

To vary one moment independently, offset it from its planned instant and time later moments from the plan so shifts do not accumulate.

## Required outcomes

Never add goals through a manner. Preserve required events, contacts and goals for every draw and at every display level of detail.

Compare each shifted wish with its original statement. Verify each occurrence's opponents against the shift-report rules in the `prepareShifts` JSDoc in `@automovie/kinematics`.

Trace indirect effects through declared dependencies without requiring an unselected dependent touch report to name the manner.

For a free shift without a selected wish, compare the body's pose against the unshifted performance.

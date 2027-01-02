# Check the performance

Use existing production callers through the public SDK to check outcomes at named instants, exact event order and contacts throughout declared intervals. Change a dependency's timing and verify which instants follow it.

Independently check final position, rotation and size after composition. For visual approximations, limit local-frame displacement to 0.5% of the feature's reference extent, shortest rotation to 0.5 degrees (including twist unless unconstrained) and absolute size error to 0.5% of reference magnitude. For a zero reference, document a positive characteristic extent of the feature or its owner without substituting scene size or distance from origin.

Honor tighter limits and check exact events, decisions, attachment intervals and geometric constraints separately from visual approximations.

For a repeated passage, vary one part's approach overlap while holding another's fixed, checking arrival times and rates on both sides of each join. On a shared coordinate, verify a stop at zero overlap, holds, reversals and between passes, and verify continuous travel in the same direction with positive overlap.

Use each constraint's tolerance or the staging default. Count only `met` as satisfying a request, and verify the declared outcome for an intentional miss.

For every unmet request or preference, check the reported answer and returned motion against the named statement, verifying any reported gap and its cause and investigating every unexpected miss.

Require proof for `impossible`, treat `nearest` as the best result found, and distinguish `undecided` from `untested`.

Check the finding for each outcome; when several answers share one finding, verify the worst miss.

| Outcome | Explicit demand | Preference only | Other constraint |
| --- | --- | --- | --- |
| `impossible` or `nearest` | Error | Warning | Error |
| `undecided` | Error | Warning | Warning |
| `untested` | Error | No separate miss finding | No separate miss finding |

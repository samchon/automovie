# Check the performance

Use the public SDK. Check outcomes at named instants, exact event order and contacts throughout their declared intervals. Change the timing of a dependency and verify which instants follow it.

Independently check final position, rotation and size after composition. For visual approximations, limit displacement in a common local frame to 0.5% of the feature's reference extent, the shortest rotation to 0.5 degrees and absolute size error to 0.5% of the reference magnitude. Include twist unless unconstrained. For a zero reference, document a positive characteristic extent of the feature or its owner. Never substitute scene size or distance from the origin.

Honor tighter limits. Check exact events, decisions, contact and physical constraints separately from visual approximations.

For a repeated passage, vary the approach overlap of one part while keeping another's fixed. Check each part's arrival times and rates on both sides of each join. On a coordinate shared by successive approaches, verify a stop at zero overlap, at holds and reversals, and between passes. With positive overlap, check that the coordinate can continue through an intermediate position in the same direction.

Use each constraint's tolerance or the staging default. Count only `met` as satisfying a request. For an intentional miss, verify the declared outcome, such as landing beside the target.

For every unmet request or preference, check the reported answer and returned motion against the named statement. Verify any reported gap and its cause. Investigate every unexpected miss.

Require proof for `impossible`. Treat `nearest` as the best result found. Distinguish an inconclusive test (`undecided`) from an omitted one (`untested`).

Check the finding for each outcome. When several answers share one finding, verify the worst miss.

| Outcome | Explicit demand | Preference only | Other constraint |
| --- | --- | --- | --- |
| `impossible` or `nearest` | Error | Warning | Error |
| `undecided` | Error | Warning | Warning |
| `untested` | Error | No separate miss finding | No separate miss finding |

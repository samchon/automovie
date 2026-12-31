# Fit a path

- Add a waypoint only when a span cannot clear an obstacle.
- Keep incoming and outgoing rates separate at impact.

## Check clearance and contact

Use the [spatial and physical queries](../mission/ownership.md) to check every declared clearance and contact on drawn frames. Include premature contact on approach. For [interval requirements](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval), use Physics bounds over each continuous span of the final motion, including between clear frames.

Check a new or reshaped collider at its first instant, even against a stationary pose.

Subdivide a continuous span only while certified bounds leave the result undecided. Limit the number of bisections for each pair at grazing contact. Carry unresolved spans into the report as undecided and missing checks as untested.

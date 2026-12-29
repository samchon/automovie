# Fit a path

- Add a waypoint only when a span cannot clear an obstacle.
- Keep incoming and outgoing rates separate at impact.

## Check clearance and contact

Use the [spatial and physical queries](../mission/ownership.md) to check every declared clearance and contact on the [drawn frames](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval). Include premature contact on approach.

Check a new or reshaped collider at its first instant, even against a stationary pose.

Subdivide a continuous span only while certified bounds leave the result undecided. Limit the number of bisections for each pair at grazing contact.

# Fit a path

- Honor authored waypoints, apexes and orientation keys. Add avoidance points only for a requested obstacle constraint.
- Keep incoming and outgoing rates separate at impact.

## Check clearance and contact

Use [geometric measurements](../mission/ownership.md) for requested clearance. Check attachment error on the composed frames. Include premature contact on approach. For [interval requirements](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval), use Physics bounds over each continuous span of the final motion, including between clear frames.

Check a new or reshaped collider at its first instant, even against a stationary pose.

Subdivide a continuous span only while certified bounds leave the result undecided. Limit the number of bisections for each pair at grazing contact. Carry unresolved spans into the report as undecided and missing checks as untested.

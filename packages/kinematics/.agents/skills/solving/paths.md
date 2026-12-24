# Paths

## Fit and verify a path

Place keys at changes of support, direction or constraint, and add a waypoint only when a span cannot clear an obstacle. Separate incoming and outgoing rates at impact.

Check clearance and contact over each [interval](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval), including premature contact on the approach and attachments between the recorded states of a simulation. Split where a collider appears, disappears or changes shape, because an incoming sweep certifies only the shapes it followed. Check a new surface at its first instant, also against a pose at rest.

After inserting a key, recheck every span whose coefficients changed, with position, velocity and acceleration at both joins.

## Retarget a clip

Refit a clip to the target proportions and joint limits. To infer a planted interval, check both height and speed relative to the support, because a sliding contact can stay at the height of its support.

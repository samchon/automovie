# Fit and verify a path

Place keys at changes of support, direction or constraint, including impact and release. Add a waypoint when a span cannot clear an obstacle.

## Prepare the curve

Derive coefficients from the keys and declared interpolation, independent of process settings.

For rest-to-rest minimum-jerk travel of signed displacement $\Delta x$ over duration $T>0$, check the speed limit at the midpoint, where the peak speed $15|\Delta x|/(8T)$ occurs.

Use Hermite tangents for prescribed velocities. Separate incoming and outgoing rates at impact.

## Check the interval

Check clearance and contact over each interval under [Keep the accuracy](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval).

Split where a collider appears, disappears or changes shape. Check each new surface at its first instant, including a fixed terminal pose. An incoming sweep can only certify the shapes it followed.

For a scheduled contact, evaluate its frame at the known event time. Certify the approach against premature contact and each sustained constraint over its full interval.

Refit the smallest span that keeps the path's order of continuity and rate limits at its joins. After inserting a key, recheck position, velocity, acceleration and clearance at both joins and throughout every span whose coefficients changed.

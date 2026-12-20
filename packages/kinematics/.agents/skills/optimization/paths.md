# Fit and verify a path

These rules govern the compiler's path and playback services.

Place keys at changes of support, direction or constraint, including impact and release. Add a waypoint when a span cannot clear an obstacle.

## Prepare the curve

Derive coefficients from the keys and declared interpolation, independent of process settings.

### Travel between stops

For signed displacement $\Delta x$ over duration $T>0$, set $u=t/T$ with $0\le u\le1$. With zero velocity and acceleration at both ends, minimum-jerk motion gives

```math
\begin{aligned}
x(u)&=x_0+\Delta x(10u^3-15u^4+6u^5)\\
\max |\dot x|&=\frac{15|\Delta x|}{8T}.
\end{aligned}
```

Check the speed limit at the midpoint, where the peak occurs.

### Moving endpoints

- Use Hermite tangents for prescribed velocities. Separate incoming and outgoing rates at impact.
- When the supported interpolation uses modified Akima, check its intermediate tangents for overshoot.

## Check the interval

Check clearance and contact over each interval under the root `optimization` skill. To bound the travel of a surface, add root translation and each ancestor joint's angular travel in radians times its maximum lever length over the interval.

Split where a collider appears, disappears or changes shape. Check each new surface at its first instant, including a fixed terminal pose. An incoming sweep can only certify the shapes it followed.

For a scheduled contact, evaluate its frame at the known event time. Certify the approach against premature contact and each sustained constraint over its full interval.

Repair the smallest span that keeps the path's order of continuity and rate limits at its joins. A speed violation can force a different elbow branch before the first missed contact. After inserting a key, recheck position, velocity, acceleration and clearance at both joins and throughout every span whose coefficients changed.

## Prepare playback

Resolve fixed holds once in their support frame. For a live goal moving relative to the root, evaluate only the required chain analytically at the requested time.

For a triangular blend over two continuous parameters, prepare the triangulation once. Use neighbouring triangles to accelerate lookup only if every starting triangle gives the same result as exhaustive search.

Integrate a simulated response with all coupled participants. Specify how to interpolate recorded states. Test rotating attachments between records.

For a garment passed to a new support, match the incoming anchor to the outgoing position and velocity. Preserve particle state through release.

Start each cloth time step from the last accepted pose and its velocities. Move the skin and the held band over the same interval. Then check contact along the delivered interpolation, including the straight segment when playback is linear.

## Use recorded motion

### Retarget a clip

Refit a clip to the target proportions and joint limits. To infer a planted interval, check both height and speed relative to the support over the entire interval. A sliding foot can stay at ground height.

For floor-relative motion, measure root pelvis travel from standing. Scale descent by the ratio of target to source standing crotch height. Preserve ascent in metres when the action specifies a rise.

Test a crouch and a jump on the source and target rigs. Check the rates where the scale changes at neutral.

### Select a clip

Use motion matching only with a licensed corpus covering the required entries, exits and contacts. Report uncovered queries. Select an alternative only when the declaration explicitly defines that outcome.

Compare transition errors and search cost with the procedural action on held-out performances.

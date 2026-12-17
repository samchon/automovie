# Fit and verify a path

Place keys at changes of support, direction or constraint, including impact and release. Add a waypoint when a span cannot clear an obstacle. Output frame rate must not determine the fit.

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
- Estimate intermediate tangents with modified Akima and limit overshoot.

### Solved values between keys

When a curve replaces a value that is solved at each instant, solve it at the events and at the midpoint of each span. Keep every solved instant as a key. Subdivide only the spans whose interpolation error exceeds the consumer's tolerance.

Split the curve where the value jumps or its rule changes. Subdivision never converges across a jump, and crowded keys make a smooth spline oscillate. Set a finest span that does not depend on the output frame rate.

## Check the interval

For a degree $n\ge1$ joint coordinate in Bernstein form over $T>0$ seconds, let $b_i$ be its coefficients. Bound the coordinate by their range and its rate by the range of

```math
v_i=\frac{n}{T}(b_{i+1}-b_i),\qquad 0\le i<n.
```

For each surface, add root translation travel and each ancestor joint's angular travel in radians times its maximum lever length over the interval. Include both surfaces and numerical error when comparing travel with clearance. Bound travel through reversals and deviation from the straight chord between poses.

Let $m_0,m_1\ge0$ be the margins at the ends and $L$ a bound on the margin's total variation over the interval. A margin that falls below zero and returns must vary by more than $m_0+m_1$, so the interval holds when

```math
L\le m_0+m_1.
```

If the margin can drop by at most $D$ from an endpoint to any interior instant, that endpoint alone certifies a nonnegative margin when its value is at least $D$. A bound on pairwise differences does not bound total variation across repeated reversals.

Split where a collider appears, disappears or changes shape. Check each new surface at its first instant, including a fixed terminal pose. An incoming sweep can only certify the shapes it followed.

Subdivide uncertain spans down to a stated resolution. A failed bound calls for a tighter bound or a full check. Report any remaining uncertainty separately from a measured collision. Interior samples can disprove safety but cannot certify it.

A certificate covers only the curve it bounded. Check again after joint projection, composition, retiming or resampling for export. Retiming a clear path can move it into a moving obstacle.

For a scheduled contact, evaluate its frame at the known event time. Certify the approach against premature contact and each sustained constraint over its full interval. Search for an unscheduled first contact only over the interval where it can occur.

Repair the smallest dependent span that preserves continuity and rate limits at its boundaries. A speed violation can force a different elbow branch before the first missed contact. After inserting a key, recheck position, velocity, acceleration and clearance at both joins and throughout every span whose coefficients changed.

## Prepare playback

Resolve fixed holds once in their support frame. For a live goal moving relative to the root, evaluate only the required chain analytically at the requested time.

For a triangular blend over two continuous parameters, prepare the triangulation once. Use neighboring triangles to accelerate lookup only if every starting triangle gives the same result as exhaustive search.

Simulate only a response that kinematics cannot express. Integrate once over its active interval with all coupled participants. Specify how to interpolate recorded states and test rotating attachments between records. A seek must require no integration.

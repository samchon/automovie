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

## Check the interval

For a degree $n\ge1$ joint coordinate in Bernstein form over $T>0$ seconds, let $b_i$ be its coefficients. Bound the coordinate by their range and its rate by the range of

```math
v_i=\frac{n}{T}(b_{i+1}-b_i),\qquad 0\le i<n.
```

Convert angular travel to a distance bound using a maximum lever length. Include both surfaces and numerical error when comparing travel with clearance. Equal endpoints can hide interior motion.

Split where a collider appears, disappears or changes shape. Check each new surface at its first instant, including a fixed terminal pose. An incoming sweep can only certify the shapes it followed.

Subdivide uncertain spans. A failed bound calls for a tighter bound or a full check. Report any remaining uncertainty separately from a measured collision. Interior samples can disprove safety but cannot certify it.

Repair the smallest dependent span that preserves continuity and rate limits at its boundaries. A speed violation can force a different elbow branch before the first missed contact. Recheck position, velocity, acceleration and clearance through both joins after inserting a key.

## Prepare playback

Resolve fixed holds once in their support frame. For a live goal moving relative to the root, evaluate only the required chain analytically at the requested time.

For a triangular blend over two continuous parameters, prepare the triangulation once. Use neighboring triangles to accelerate lookup only if every starting triangle gives the same result as exhaustive search.

Simulate only a response that kinematics cannot express. Integrate once over its active interval with all coupled participants. Specify how to interpolate recorded states and test rotating attachments between records. A seek must require no integration.

# Fit and verify a path

Place keys at changes of support, direction or constraint, including impact and release. Add a waypoint when a span cannot clear an obstacle. Output frame rate must not determine the fit.

## Prepare the curve

Derive coefficients from the keys and declared interpolation, independent of process settings.

- Between stops with zero endpoint acceleration, minimum-jerk progress `10u³ − 15u⁴ + 6u⁵` in normalized time u peaks in speed at 1.875 times the mean.
- Use Hermite tangents for prescribed velocities. Separate incoming and outgoing rates at impact.
- Estimate intermediate tangents with modified Akima and limit overshoot.

## Check the interval

Bound polynomial joint coordinates and rates by their Bernstein coefficients. Compare available clearance with an upper bound on relative travel of both surfaces, including rotation and numerical error. Equal endpoints can hide interior motion.

Subdivide uncertain spans. Retain the full check where a bound cannot certify safety. Repair the smallest dependent span that preserves continuity and rate limits at its boundaries. Recheck contact and clearance throughout every affected interval.

## Prepare playback

Resolve fixed holds once in their support frame. For a live goal moving relative to the root, evaluate only the required chain analytically at the requested time.

For a triangular blend over two continuous parameters, prepare the triangulation once. Use neighboring triangles to accelerate lookup only if every starting triangle gives the same result as exhaustive search.

Simulate only a response that kinematics cannot express. Integrate once over its active interval with all coupled participants. Specify how to interpolate recorded states and test rotating attachments between records. A seek must require no integration.

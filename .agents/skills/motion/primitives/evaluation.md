# Real-time evaluation

A primitive meets the [pose-by-time contract](../laws/law-design.md#pose-by-time) and its real-time budget by computing only at keys and sampling prepared data between them.

## Solving at keys

Run solvers, collision searches and fits only at keys, or not at all. Use a closed form where it meets the bounds.

Run a physical solve or a diagnostic during preparation or sampling only over the interval and degrees of freedom that need it. Simulate only a response that kinematic motion cannot show.

Retain exact event states and any curve or solver trajectory needed between events.

## Curves between keys

Between keys, sample a closed form or a prepared curve. A channel's curve passes through its key values with a continuous rate.

A [stop key](../laws/effector-goals.md#keys-in-time) has a zero tangent, so a segment between two stops is the minimum-jerk quintic (Flash and Hogan 1985). A key with a declared velocity, such as a contact made at speed, keeps that velocity as its tangent. Any other key takes the modified Akima tangent, as Godot's `makima_tangent` does. `AutoMovieEngineMotionKeyCurve` prepares these curves. Use no spline that matches acceleration across keys, since it overshoots between unevenly spaced keys.

Bound a joint channel between keys without sampling it. Write each segment in Bernstein form: when every coefficient lies within the joint's range, so does the whole segment. Drake's `AddPositionBounds` uses this convex hull property of its B-spline control points.

Move a reaching hand between keys on a straight minimum-jerk path in its target's frame (Flash and Hogan 1985). When the root travels during a stroke, express that path in the moving shoulder or hip frame.

## Fitting a path

When fitting a path, fix its branch and contact times as keys first. Then add keys only where the curve's error against the path exceeds its bound. Add one at the deepest error and measure again (AutoKnots, Vitenti et al. 2024). AutoKnots measures that error at its own test points; collision and contact checks still run only at keys.

Retime a path to rate and acceleration limits with TOPP-RA (Pham and Pham 2018). Locate a bracketed one-dimensional extremum or root by Brent's method (Brent 1973).

## Contact stops

A contact stop between two performers is a key. Locate it once in preparation with a continuous collision query on both performers' displayed paths, as `fcl` and `bullet3` implement one, never by scanning frames. Then fit only at that key.

Resolve stops in time order, so each sees the earlier ones. A stop that changes a path changes every later contact candidate involving that path.

## Prepared reuse

Reuse a prepared pose for a hold when the base, goals, contacts and collision conditions are fixed in its working frame. Reuse a prepared curve for a repeat when those conditions recur at the same phase. Verify pose, rates and contacts at each join.

## Sampling

Find the segment by binary search over the key times, and evaluate its prepared coefficients.

At each sample, place a limb that has a goal by closed-form IK on the goal's live frame. Take its swivel and twist from their curves, so a held contact stays exact while the body moves.

Keep invariant work in preparation. Reuse the evaluated pose where consumers need the same sample.

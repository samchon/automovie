# Real-time evaluation

A primitive meets the [pose-by-time contract](../laws/law-design.md#pose-by-time). It meets its real-time budget by computing only at keys and sampling prepared data between them.

## Tolerances

Distinguish visual and physical quality gates from internal solver stopping tolerances. Take every solver stop, admission and search bound from `AutoMovieEngineFilmTolerance`, the bounds the motion audit reads. Refine a position or an angle no finer than its refinement resolution, and record any tolerance change with visual justification in the commit body. Admit a pose against the colliders and body pairs the audit reads, and against no other geometry.

## Solving at keys

Run solvers, collision searches and fits only at keys, or not at all. Use a closed form where it meets the bounds.

Fit each candidate's key poses before planning any path between them. Drop a candidate whose key pose fails, and refuse in preparation when no candidate remains.

Run a physical solve or a diagnostic during preparation or sampling only over the interval and degrees of freedom that need it. Solve during sampling only what depends on a live input other than the time. Simulate only a response that kinematic motion cannot show.

Read known targets, contact intervals, intentional contact exemptions, fixed postures and active channels from typed inputs to skip unneeded searches, settlement passes and unrelated broadphase checks. Never branch on a template name.

Keep exact event states and any curve or solver trajectory needed between events in the prepared data.

## Curves between keys

Between keys, sample a closed form, a prepared curve or a prepared table by index. A channel's curve passes through its key values with a continuous rate.

A [stop key](../laws/effector-goals.md#keys-in-time) has a zero tangent, so a segment between two stops is the minimum-jerk quintic (Flash and Hogan 1985). A key with a declared velocity, such as a contact made at speed, keeps that velocity as its tangent. An impact or release that changes a rate declares its key's in and out velocities, as glTF `CUBICSPLINE` keys hold separate in and out tangents. Any other key takes the modified Akima tangent, as Godot's `makima_tangent` does.

Keep each segment between monotone keys monotone (Fritsch and Carlson 1980). Limit a modified Akima tangent there to the Fritsch-Carlson region. Set a tangent whose sign opposes the segment's slope to zero, then scale (α, β) so that α² + β² ≤ 9. Here α and β are the end tangents over the segment's slope. Refuse a declared velocity that leaves the segment non-monotone, and report its admissible range. With a stop at the other end, that range is 0 ≤ V ≤ 3Δ/T for a segment moving Δ in T seconds. A wind-up is a key of its own. `AutoMovieEngineMotionKeyCurve` prepares these curves. Use no spline that matches acceleration across keys, since it overshoots between unevenly spaced keys.

Bound a joint channel between keys without sampling it. Write each segment in Bernstein form: when every coefficient lies within the joint's range, so does the whole segment. The test is sufficient but not necessary, so subdivide a failing segment once before refusing it. Drake's `AddPositionBounds` uses this convex hull property of its B-spline control points (`kinematic_trajectory_optimization.cc:647-690`).

Certify a segment between two keys clear without reading frames. It is clear when the bound on each part's travel over it stays below the clearance read at its start. This is conservative advancement, as in `fcl` (`tbv_motion_bound_visitor-inl.h`). Where the bound fails, add a key there.

Move a reaching hand between keys on a straight minimum-jerk path in its target's frame (Flash and Hogan 1985). When the root travels during a stroke, express that path in the moving shoulder or hip frame.

## Fitting a path

When fitting a path, fix its branch and contact times as keys first. Then add keys only where the curve's error against the path exceeds its bound. Add one at the deepest error and measure again (AutoKnots, Vitenti et al. 2024). Measure that error in the goal's task space, such as the hand's distance from its path, against the channel's film tolerance. Split no interval below a finest width that the channel's readings resolve; the paper sets none. AutoKnots reads only that error at its test points. Collision and contact checks run only at keys, and the certification under [curves between keys](#curves-between-keys) covers the span between them.

Retime a path to rate and acceleration limits with TOPP-RA (Pham and Pham 2018). Locate a bracketed one-dimensional extremum or root by Brent's method (Brent 1973).

## Contact stops

A contact stop between two performers is a key. Locate it once in preparation with a continuous collision query on both performers' displayed paths, as `fcl` and `bullet3` implement one, never by scanning frames. Then fit only at that key.

Separate pre-scheduled contact waypoints from earlier first-contact discovery. Evaluate a scheduled contact frame once at its resolved time and share it across participants. Restrict continuous first-contact queries to the narrow active interval where an earlier obstruction can occur, and supply certified closing-speed bounds for conservative advancement.

Never re-enter a moving partner's whole-body solver while fitting another performer. Read the partner's prepared path, or solve the shared contact frame together first.

Resolve stops in time order, so each sees the earlier ones. A stop that changes a path changes every later contact candidate involving that path.

## Refusals

Check the domain conditions the types cannot express before any solve, such as an event outside its action's duration or an exact goal beyond reach. Refuse in preparation with a typed refusal, never a thrown generic error. Name the performer, action, instant and failed constraint, with the measured value, its bound and the feasible range or fix. A caller never catches an error to retry nearby inputs.

## Prepared reuse

Prepare one pose for a hold whose base, goals, contacts and collision conditions are fixed in its working frame. Prepare one curve for repeats in which those conditions recur at the same phase. Compare reuse keys in root-local coordinates where posture and self-clearance are invariant under rigid motion. Skip re-preparation during settlement when no upstream dependency, entry state or active stop changed. Verify pose, rates and contacts at each join.

## Sampling

Read a prepared curve under [time](../laws/time.md#reading-a-curve).

At each sample, place a limb by closed-form IK only when its goal moves relative to its root, taking its swivel and twist from their prepared curves so a held contact stays exact while the body moves. Never run a swivel search, solve a static hold or re-project an already-settled posture or digit closure during sampling.

Evaluate only the requested channels and their dependencies. Compute each value once per sample and pass it to its consumers.

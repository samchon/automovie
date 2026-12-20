# Clocks and transitions

These rules govern the compiler's timing services.

## Place the action

Resolve each duration from its prerequisites. A placed target can determine travel time. A successor may need only the prefix through a cue. Keep the clock mapping separate from progress along the path.

Project each shared instant once from its owning clock. Preserve coincident events and their order. Reject conversions that collapse distinct required instants. Frame rounding or an epsilon can transfer control to the wrong action.

Select the interval in film time before mapping to local time. Use `[start, end)` for adjacent spans. Preserve explicit terminal samples, point contacts and one-sided limits. A rounded inverse can fall on either side of the seam.

## Agree on a shared clock

Identify each participant's action and role before measuring it. Derive each role's minimum travel time from its own entry and prepared path, including any later departure. Keep a role that is not yet measured distinct from one that needs no time. Intersect the feasible arrival intervals with the authored clock. Check the time left for each role after mapping back to its local phases.

Solve departure directly from the known event time and prepared approach when the lead is fixed. For a moving target, restrict the timing equation to the feasible interval. Compute each role's duration bounds before solving the group's clock. Apply that schedule to the timed paths. Never make the bounds depend on the schedule they constrain.

Use a full placement to validate the remaining freedoms against the displayed trajectory. Publish one agreement to all roles. If it fails, report the failure for this request. Leave any previously accepted revision intact.

Preserve upper bounds and gaps in each role's feasible durations. The largest minimum can lie in another role's gap. Verify the proposed clock in the composed placement. Compare the achieved event time with the request, including when the solver reports success.

## Transform rates

For a local clock $\tau(t)$ and channel $x$, apply the chain rule in film time $t$.

```math
\frac{d}{dt}x(\tau(t))=x'(\tau(t))\,\tau'(t)
```

A mirrored return reverses the rate. A hold has zero local rate. Keep one-sided rates at a cut.

## Join moving actions

Start from the displayed state at the cut. Carry position, orientation, rates, active supports and held objects. Match cycles at corresponding support phases.

Redirect from the current velocity. Preserve constraints first, then decay residual offsets with continuous value and velocity. Compare componentwise and fixed-direction decay on a moving cut. Projecting angular velocity onto the offset axis loses transverse motion.

Dispatch no event when seeking a pose.

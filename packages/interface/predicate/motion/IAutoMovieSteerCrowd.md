# src/motion/IAutoMovieSteerCrowd.ts#IAutoMovieSteerCrowd.IProps

## @evidence contracts/development/common.md#meaningful-documentation

The steering pass takes planar agents and optional obstacles in reporting order and a film interval in seconds. It defaults to a 1/60 second integration step, a 0.5 second relaxation time and a 3 second horizon. An empty agent list yields empty outputs.

## @evidence contracts/development/design.md#principled-representation `AutoMovieEngineMotionCrowd.steer` checks agent radius, desired speed and goal presence. The integrator checks forward time and a positive step for nonempty passes. Callers provide finite data, valid convex footprints and positive law times.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The engine owns the pass, while `HumanCrowd` converts formation leaders and obstacles to these inputs. The optional contact response lets an animation opt into overlap forces. Human formation travel omits it and uses reported contacts for its participant refusal.

# src/motion/IAutoMovieSteerCrowd.ts#IAutoMovieSteerCrowd.IPanic

## @evidence contracts/development/common.md#meaningful-documentation

During the active film interval, `speed` is the desired speed in metres per second. `body` gives outward acceleration per metre of penetration in inverse seconds squared. `friction` damps the tangential relative speed per metre of penetration in inverse metre-seconds.

## @evidence contracts/development/design.md#principled-representation

The engine activates the law from the pass start by default, clamps earlier onset to that start in effect and skips an onset at or after the end. The active preparation checks negative coefficients and nonpositive speed. It supplies an acceleration reader when at least one coefficient is nonzero.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The optional law changes the driving speed and adds local overlap acceleration. The existing per-agent position-rate cap remains in force. Obstacle slip reads translation velocity, and the existing contact output stays available for diagnostics.

# src/motion/IAutoMovieSteerCrowd.ts#IAutoMovieSteerCrowd.IPropsLaw

## @evidence contracts/development/common.md#meaningful-documentation

The law's relaxation and anticipation horizon are positive finite seconds, with defaults of 0.5 and 3 seconds when omitted.

## @evidence contracts/development/design.md#principled-representation

The caller supplies the two valid positive values together. The steer owner reads each once and passes the time step through the separate trajectory integrator.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Relaxation sets desired-velocity response and the route's slowing distance. The horizon bounds the anticipation term and the avoidance geometry. Both are shared by the pass.

# src/motion/IAutoMovieSteerCrowd.ts#IAutoMovieSteerCrowd.IResult

## @evidence contracts/development/common.md#meaningful-documentation

Trajectories follow input agent order. Contacts carry the first observed knot's time and depth after a second consecutive overlap deeper than 1e-9 metres confirms the episode.

## @evidence contracts/development/design.md#principled-representation

The steer owner maps canonical integration slots back to input indices. The contact pass reports one record per sustained episode in detection order and locates arrivals from the stored knots.

## @evidence contracts/development/design.md#minimal-and-owned-surface `HumanCrowd` reads world positions to build formation trajectories and maps the reported contact indices to participants or obstacle subjects. It forwards the arrival time from the same pass.

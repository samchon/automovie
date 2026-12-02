# src/motion/AutoMovieEngineMotionSecondary.ts#AutoMovieEngineMotionSecondary.prepare

## @evidence contracts/development/common.md#meaningful-documentation

Prepares passive follow-through over a forward film interval with maximum knot spacing `step`, defaulting to 1/240 second. The returned reader uses live anchor, centre rotation and ordered colliders. A nonforward interval, nonpositive step or invalid rest-joint frequency, damping or length returns a reason.

## @evidence contracts/development/implementation.md#principled-implementation

Each carried tip is an independent linear damped oscillator in centre space. Its drive is gravity minus carriage acceleration, plus wind scaled by twice the damping ratio times angular frequency. Central second differences and four-point endpoint differences recover cubic-path acceleration on an equally spaced grid. Over each linearly driven interval the oscillator's closed form propagates displacement and rate, beginning at gravity equilibrium and continuing after the final knot under the final gravity load. The display pass projects each tip onto its segment length sphere before resolving the colliders on that sphere. Exact oscillator response applies to the prepared drive, and collision clearance depends on the available directions and collider order.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation shares one grid across joints, reads the anchor and centre at the knots and advances each joint once per interval. Wind is sampled on that grid during preparation only for damped joints. For J joints and K knots, retained response storage and preparation are O(JK + K). A read locates one interval and evaluates one response per joint, with a projection for each joint and live collider. There is no propagated sample state between reads.

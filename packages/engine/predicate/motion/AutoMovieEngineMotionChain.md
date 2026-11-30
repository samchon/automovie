# src/motion/AutoMovieEngineMotionChain.ts#AutoMovieEngineMotionChain.aim

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states the frame composition, the share by swing reach, the projection for each limit variant, the limits a clinical constraint carries that the aim does not read, the antiparallel rule about `up`, the stopping rule, the result's residual, when to use it instead of `reach`, and each refused input with its fix.

## @evidence contracts/development/implementation.md#principled-implementation

The solve follows the cyclic aim of Godot's `AimModifier3D` and Unity Animation Rigging's Multi-Aim without their frame-to-frame interpolation: each pass turns the links about one world axis by shares of the remaining angle and projects each link onto its limit at once, so no articulation outside its limit is ever returned. Clinical limits round-trip through the engine's own `decomposeJointRotation` and `jointToQuaternion` on the link's axes and hold each box; a combined swing cap scales flexion and abduction together by bisection. Cone and swing-twist limits split the articulation into swing and twist about the link's twist axis (Dobrowolski 2015) and hold each within its bound, the same decomposition the articulated rig admits by. The turn's angle is read as `atan2` of the sine and cosine, so a residual of a thousandth of a degree keeps its digits, and only directions parallel to rounding count as aligned. An antiparallel aim turns about the declared `up`, never an arbitrary perpendicular. Every solve cold-starts from the given articulations and runs a fixed pass budget in rig order, so it carries no state and gives the same result for the same inputs.

## @evidence contracts/development/implementation.md#efficient-algorithms

A pass costs one walk applying the shares and projections and one forward-kinematic walk reading the turn that remains, which is both the pass's residual and the next pass's turn: linear in the chain's length. The pass count is bounded by the budget, 32 by default, and a chain whose links are not limited reaches the target within the first pass when the target is far from the links' origins.

# src/motion/AutoMovieEngineMotionChain.ts#AutoMovieEngineMotionChain.reach

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states each solver's construction and source, the hinge roll, the per-step limit bounds, the stopping rule, the out-of-reach rule and its reported span, how an asked attitude yields to the point, the straight-chain case and the pole's role in it, how `fabrik` and `ccd` differ on a target the limits cannot meet, when to use each solver and when to use `aim`, and each refused input with its fix.

## @evidence contracts/development/implementation.md#principled-implementation

The two-link solve is the law-of-cosines construction of Unity's `SolveTwoBoneIK` and Godot's `TwoBoneIK3D`: the middle joint is placed where both segment lengths meet in the plane of the root joint, the target and the pole, each link turned onto its placed segment by the least rotation, and, before a hinge, the first link rolled about its own segment so the hinge's axis stands normal to the bend plane, so a knee or an elbow bends about its own axis. The iterative solves are FABRIK (Aristidou and Lasenby 2011) and cyclic coordinate descent as Godot's `FABRIK3D` and `CCDIK3D` run them, with limits bounded at every step: FABRIK's backward pass holds each segment within the next link's swing reach and rest bend, as Godot's cone limitation does, and its forward pass and every CCD step project the link onto its exact limit with the same clinical and swing-twist projections the aim uses. Unlike Unity's solvers, a target out of reach is never reached for by straightening the chain: the posture so far is returned with its residual, and the two-link solve reports the reachable span, so the owner refuses with the feasible range. Every solve cold-starts from the given articulations, iterates in rig order under a fixed pass budget, and carries no state, so the same inputs give the same result.

## @evidence contracts/development/implementation.md#efficient-algorithms

The two-link solve is a closed form: at most two candidate rolls, each a fixed number of rotations and forward-kinematic walks over two links. A FABRIK pass is one backward walk over the joints and one forward walk that carries the running frame and ends on the tip's frame, from which the residual is read, linear in the chain's length; a CCD pass walks tip to root once, moving the reached point with each link's actual turn instead of re-running the chain, also linear. Both stop at the budget or at the tolerance, and an out-of-reach target is detected before any pass from the segment lengths alone.

# src/motion/AutoMovieEngineMotionChain.ts#AutoMovieEngineMotionChain.AIM_ITERATIONS

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states it is the aim's default pass budget.

# src/motion/AutoMovieEngineMotionChain.ts#AutoMovieEngineMotionChain.AIM_TOLERANCE

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states it is the aim's default residual, in degrees, below which the passes stop.

# src/motion/AutoMovieEngineMotionChain.ts#AutoMovieEngineMotionChain.REACH_TOLERANCE

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states it is the residual, in metres, at or below which a closed-form reach keeps an asked attitude, and why a tenth of a millimetre suffices.

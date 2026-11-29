# src/motion/AutoMovieEngineMotionWarp.ts#AutoMovieEngineMotionWarp

## @evidence contracts/development/common.md#meaningful-documentation

The namespace comment names motion warping and its sources (Witkin and Popović 1995, Unreal's Motion Warping, Unity's `Animator.MatchTarget`), states the three steps a warp is read in, each a pure function, and why the minimum-jerk share adds no step to speed or acceleration (Flash and Hogan 1985).

## @evidence contracts/development/implementation.md#principled-implementation

It is the engine's one warp owner: the clip-level `AutoMovieEngineMotionTrajectory.warpRoot` reads its share, its application and its turn, and every entity's warp command delegates here, so the displacement map has one implementation.

## @evidence contracts/development/implementation.md#efficient-algorithms

Every member is closed form except the skew share's path length, which is prepared once per window and then read by table lookup.

# src/motion/AutoMovieEngineMotionWarp.ts#AutoMovieEngineMotionWarp.displacement

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states the turn (match or face, wrapped into (-180, 180], weighed), how a pivot turns the landing point so a point on the entity lands exactly, and that the translation is weighed in the target frame's axes.

## @evidence contracts/development/implementation.md#principled-implementation

The turn is the difference of headings about world +Y, so a pitched or rolled frame warps only its heading, as Unreal's warp does. Turning the landing point about the pivot before taking the translation makes the composed rigid motion carry the point onto the target, the identity `pivot + Y·(landing − pivot) + translation = target` holding with full weights. The mask is applied in the target frame, Unity's convention, by a rotation in and out.

## @evidence contracts/development/implementation.md#efficient-algorithms

Two heading reads, at most one rotation about the pivot and two vector rotations for the mask: constant work.

# src/motion/AutoMovieEngineMotionWarp.ts#AutoMovieEngineMotionWarp.share

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states the share is the minimum-jerk share of the window's normalized time, 0 before and 1 from the landing on.

## @evidence contracts/development/implementation.md#principled-implementation

It reads `AutoMovieEngineMotionSampling.minimumJerkShare`, the engine's one minimum-jerk owner, which clamps its argument, so the share holds outside the window.

## @evidence contracts/development/implementation.md#efficient-algorithms

One polynomial.

# src/motion/AutoMovieEngineMotionWarp.ts#AutoMovieEngineMotionWarp.turn

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states that the turn's share runs the window's time `rate` times faster, with what a rate of 2 means.

## @evidence contracts/development/implementation.md#principled-implementation

The normalized time is scaled and clamped to 1 before the same minimum-jerk share, so the turn keeps zero rate and acceleration at both of its ends.

## @evidence contracts/development/implementation.md#efficient-algorithms

One polynomial.

# src/motion/AutoMovieEngineMotionWarp.ts#AutoMovieEngineMotionWarp.skew

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states the share is the path length travelled over the window's whole length, prepared once, that a pause gains nothing, that the length is a polyline because a path has no closed-form length in general, and the fallback for a path that does not move.

## @evidence contracts/development/implementation.md#principled-implementation

Unreal's skew warp distributes the displacement by the authored root motion's progress; the polyline through evenly spaced samples converges to the arc length as the step shrinks, and between samples the share runs along the chord, so it is continuous and monotone. A still path takes the time share rather than dividing by zero.

## @evidence contracts/development/implementation.md#efficient-algorithms

The path is read once per sample when prepared, `ceil((at − from) / step) + 1` reads; each later read is one table lookup and one interpolation.

# src/motion/AutoMovieEngineMotionWarp.ts#AutoMovieEngineMotionWarp.scale

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states the per-axis factors map the travel from the opening to the landing onto the travel to the goal, and that an axis travelled less than a millimetre keeps a factor of 1 with its displacement reported as residual.

## @evidence contracts/development/implementation.md#principled-implementation

Each world axis is scaled independently about the opening point, so the scaled path passes through the opening at the window's start and through the goal at its landing; the millimetre threshold keeps a factor from dividing by a travel the path does not make.

## @evidence contracts/development/implementation.md#efficient-algorithms

Three divisions.

# src/motion/AutoMovieEngineMotionWarp.ts#AutoMovieEngineMotionWarp.apply

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states that the point moves by the share of the translation.

## @evidence contracts/development/implementation.md#principled-implementation

A displacement map adds the displacement to the authored value, the definition in Witkin and Popović.

## @evidence contracts/development/implementation.md#efficient-algorithms

One scaled addition.

# src/motion/AutoMovieEngineMotionWarp.ts#AutoMovieEngineMotionWarp.rotate

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states that the heading turns by the share of the turn about world +Y.

## @evidence contracts/development/implementation.md#principled-implementation

The world-vertical turn is composed before the authored rotation, so the heading changes while the entity's own pitch and roll stay as authored.

## @evidence contracts/development/implementation.md#efficient-algorithms

One axis-angle quaternion, one product and a normalization.

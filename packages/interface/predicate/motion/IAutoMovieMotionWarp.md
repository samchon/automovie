# src/motion/IAutoMovieMotionWarp.ts#IAutoMovieMotionWarp

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what the namespace contracts: an authored path brought onto a target by a displacement map over a window, for any entity, and names its sources (Witkin and Popović 1995, Unreal's Motion Warping, Unity's `MatchTarget`).

## @evidence contracts/development/design.md#principled-representation

A namespace of the warp's inputs and results, each read by the engine's one warp owner and by every entity's warp command, so a human, an animal and a vehicle warp alike.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It declares a mode, a mask, a displacement and a scale and nothing else; `IAutoMovieMotionHumanWarp` aliases its mode and mask rather than declaring them again.

# src/motion/IAutoMovieMotionWarp.ts#IAutoMovieMotionWarp.Mode

## @evidence contracts/development/common.md#meaningful-documentation

The comment states how each mode reaches the path: the minimum-jerk share of the window's time, the share of its authored path length, or a per-axis scale about the opening point.

## @evidence contracts/development/design.md#principled-representation

A closed literal union of the three warps the sources define, extended by an additive member when another is needed.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Three literals, no record.

# src/motion/IAutoMovieMotionWarp.ts#IAutoMovieMotionWarp.IMask

## @evidence contracts/development/common.md#meaningful-documentation

The comment names Unity's `MatchTargetWeightMask` as the convention the weights follow.

## @evidence contracts/development/design.md#principled-representation

Translation weights per axis of the target frame, one rotation weight, the kind of turn and the turn's rate: the axes a match can weigh, each optional with a stated default, so an absent mask warps everything.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It reuses `IAutoMovieVector3` for the three weights and holds three scalars.

# src/motion/IAutoMovieMotionWarp.ts#IAutoMovieMotionWarp.IMask.translation

## @evidence contracts/development/common.md#meaningful-documentation

The weights in [0, 1] along the target frame's x, y and z; all 1 when absent.

# src/motion/IAutoMovieMotionWarp.ts#IAutoMovieMotionWarp.IMask.rotation

## @evidence contracts/development/common.md#meaningful-documentation

The rotation weight in [0, 1]; 1 when absent.

# src/motion/IAutoMovieMotionWarp.ts#IAutoMovieMotionWarp.IMask.turn

## @evidence contracts/development/common.md#meaningful-documentation

`match` turns to the target's heading and `face` toward its origin from the landing point; `match` when absent.

# src/motion/IAutoMovieMotionWarp.ts#IAutoMovieMotionWarp.IMask.rotationRate

## @evidence contracts/development/common.md#meaningful-documentation

How much faster than the translation the turn completes, at least 1, with the meaning of a rate of 2; 1 when absent.

# src/motion/IAutoMovieMotionWarp.ts#IAutoMovieMotionWarp.IDisplacement

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it is the whole displacement, applied in full at the landing instant.

## @evidence contracts/development/design.md#principled-representation

A translation and a turn about world +Y, both already masked, so applying a share of it needs no mask again.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One vector and one scalar.

# src/motion/IAutoMovieMotionWarp.ts#IAutoMovieMotionWarp.IDisplacement.translation

## @evidence contracts/development/common.md#meaningful-documentation

The translation in world metres, already masked.

# src/motion/IAutoMovieMotionWarp.ts#IAutoMovieMotionWarp.IDisplacement.yaw

## @evidence contracts/development/common.md#meaningful-documentation

The turn about world +Y in degrees, already masked.

# src/motion/IAutoMovieMotionWarp.ts#IAutoMovieMotionWarp.IScale

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the factors are taken about the path's opening point.

## @evidence contracts/development/design.md#principled-representation

Per-axis factors and the residual left along axes the path barely travels, so a scale warp never divides by a vanishing travel and the residual is applied as a displacement.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two vectors.

# src/motion/IAutoMovieMotionWarp.ts#IAutoMovieMotionWarp.IScale.factors

## @evidence contracts/development/common.md#meaningful-documentation

The factor along each world axis, 1 along an axis the path barely travels.

# src/motion/IAutoMovieMotionWarp.ts#IAutoMovieMotionWarp.IScale.rest

## @evidence contracts/development/common.md#meaningful-documentation

The displacement left along the axes that could not be scaled, in world metres, to be added as a displacement warp.

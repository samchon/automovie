# src/motion/IAutoMovieMotionHumanStep.ts#IAutoMovieMotionHumanStep.IToward

## @evidence contracts/development/common.md#meaningful-documentation

Each field states its meaning: the act's phases, the root frame arrived at whose heading is the facing, and the instants the first step lifts and the last lands.

## @evidence contracts/development/design.md#principled-representation

A walk to a place inside an act is a root frame and a window; the steps are the walk planner's, so their count and lengths come from the body and the gait rather than from the law.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Four fields, all required.

# src/motion/IAutoMovieMotionHumanStep.ts#IAutoMovieMotionHumanStep.ICapture

## @evidence contracts/development/common.md#meaningful-documentation

Each field states its unit and frame: the act's phases, the impulse in newton-seconds, world, and the instant it acts.

## @evidence contracts/development/design.md#principled-representation

A push is an impulse at an instant; whether it is absorbed, caught with steps or a fall is the engine's balance outcome of it, not a field the law states.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Three fields, all required.

# src/motion/IAutoMovieMotionHumanStep.ts#IAutoMovieMotionHumanStep.IStanceProps

## @evidence contracts/development/common.md#meaningful-documentation

The goals every candidate must bring within reach, and the candidates in the order tried.

## @evidence contracts/development/design.md#principled-representation

Base pose selection (Vahrenkamp et al. 2013) is an ordered list of candidate stances tried against the goals; the goals are effector goals, the same ones the reach commands take.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two fields, both required.

# src/motion/IAutoMovieMotionHumanStep.ts#IAutoMovieMotionHumanStep.IStance

## @evidence contracts/development/common.md#meaningful-documentation

The candidate chosen and the root frame of its stance, world.

## @evidence contracts/development/design.md#principled-representation

The root frame is what `toward` walks to, so a chosen stance becomes a part without the law measuring again.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two fields, both read by the law.

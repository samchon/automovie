# src/motion/IAutoMovieMotionHumanWarp.ts#IAutoMovieMotionHumanWarp.Mode

## @evidence contracts/development/design.md#principled-representation

An alias of the entity-agnostic warp mode, so a person's warp and every other entity's read one set of modes.

## @evidence contracts/development/design.md#minimal-and-owned-surface

An alias with nothing of its own.

# src/motion/IAutoMovieMotionHumanWarp.ts#IAutoMovieMotionHumanWarp.IMask

## @evidence contracts/development/design.md#principled-representation

An alias of the entity-agnostic warp mask, so the axes warped are stated the same way for every entity.

## @evidence contracts/development/design.md#minimal-and-owned-surface

An alias with nothing of its own.

# src/motion/IAutoMovieMotionHumanWarp.ts#IAutoMovieMotionHumanWarp.IRoot

## @evidence contracts/development/design.md#principled-representation

A root warp is the window it opens and lands on, the live target and an optional landing bone, after Witkin and Popović's motion warping: the authored path is kept and only displaced onto the target by the landing instant.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The phases, the target, two instants and three optional refinements (the landing bone, the mode, the mask).

# src/motion/IAutoMovieMotionHumanWarp.ts#IAutoMovieMotionHumanWarp.IEffector

## @evidence contracts/development/design.md#principled-representation

An effector warp displaces one effector's authored path onto a live target over a window, in the frame the displacement is added in, so a stroke in the shoulder frame keeps its shape while the root travels.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The phases, the effector, the target, two instants and three optional refinements (the frame, the mode, the mask).

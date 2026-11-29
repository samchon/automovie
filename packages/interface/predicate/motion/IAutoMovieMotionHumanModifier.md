# src/motion/IAutoMovieMotionHumanModifier.ts#IAutoMovieMotionHumanModifier

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the person's adjustments a modifier makes, when it runs within an act, and how each field of the posture is blended (joint rotations by slerp, the root, digits and scalars linearly).

## @evidence contracts/development/design.md#principled-representation

It binds the generic modifier to the person's channels and posture, and widens the readers to the plan's own posture signature, so a modifier reads the posture so far with the same resolution and evaluation arguments a primitive does.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It adds only the human readers and the evaluation; order, weight and blend stay with the generic contract and `AutoMovieMotionHumanAuthoring.act`.

# src/motion/IAutoMovieMotionHumanModifier.ts#IAutoMovieMotionHumanModifier.prepare

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that `act` calls it once per act in run order, after every primitive, and that a plan it cannot make refuses the action.

# src/motion/IAutoMovieMotionHumanModifier.ts#IAutoMovieMotionHumanModifier.write

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it returns the target posture before weighting, and that channels outside `channels` are ignored.

# src/motion/IAutoMovieMotionHumanModifier.ts#IAutoMovieMotionHumanModifier.IPrepare

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the record as what `prepare` reads.

## @evidence contracts/development/design.md#principled-representation

It narrows the generic reader to the plan's posture reader, which the composer already hands primitives.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It carries only the reader.

# src/motion/IAutoMovieMotionHumanModifier.ts#IAutoMovieMotionHumanModifier.IPrepare.before

## @evidence contracts/development/common.md#meaningful-documentation

The comment states which writers the posture so far includes and which arguments the reader takes.

# src/motion/IAutoMovieMotionHumanModifier.ts#IAutoMovieMotionHumanModifier.IWrite

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the record as what `write` reads.

## @evidence contracts/development/design.md#principled-representation

It extends the generic write with the plan's reader and the evaluation, the two inputs a person's posture read needs.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The evaluation is optional and passed through; nothing else is added.

# src/motion/IAutoMovieMotionHumanModifier.ts#IAutoMovieMotionHumanModifier.IWrite.before

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it reads the posture so far at any second.

# src/motion/IAutoMovieMotionHumanModifier.ts#IAutoMovieMotionHumanModifier.IWrite.evaluation

## @evidence contracts/development/common.md#meaningful-documentation

The comment states how to treat it (pass it on unchanged, never retain it) and when it is absent.

# src/motion/IAutoMovieMotionModifier.ts#IAutoMovieMotionModifier

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the kinds of adjustment a modifier makes, states when it runs (after the exclusive writers, by stage then list order), how its output is blended (rotations by slerp, positions and travels linearly), what weights 0 and 1 mean, that modifiers may share a channel, and that no state crosses seconds.

## @evidence contracts/development/design.md#principled-representation

The channel and pose type parameters let one stack contract serve a person, an animal or a machine, as the entity-agnostic layer requires. Stage, channels and influence are data the stack orders and weighs; only `write` and the optional `prepare` are behaviour.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The interface declares what the stack reads and nothing of how it blends. `AutoMovieEngineMotionStack` owns order, weight and application, and each entity binds its own channels and pose (`IAutoMovieMotionHumanModifier`).

# src/motion/IAutoMovieMotionModifier.ts#IAutoMovieMotionModifier.name

## @evidence contracts/development/common.md#meaningful-documentation

The comment states its use, review and refusals, and its uniqueness within the act.

# src/motion/IAutoMovieMotionModifier.ts#IAutoMovieMotionModifier.stage

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the field as the stage the modifier runs in; the stage union documents the order.

# src/motion/IAutoMovieMotionModifier.ts#IAutoMovieMotionModifier.channels

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that only these channels of the output are taken.

# src/motion/IAutoMovieMotionModifier.ts#IAutoMovieMotionModifier.influence

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the field is the weight over time and that a weight of 0 writes nothing.

# src/motion/IAutoMovieMotionModifier.ts#IAutoMovieMotionModifier.prepare

## @evidence contracts/development/common.md#meaningful-documentation

The comment states when it runs (once per act, in run order, after every exclusive writer is prepared), what it reads, and that a plan it cannot make refuses the action.

# src/motion/IAutoMovieMotionModifier.ts#IAutoMovieMotionModifier.write

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it returns the target pose before weighting, and that channels outside `channels` are ignored.

# src/motion/IAutoMovieMotionModifier.ts#IAutoMovieMotionModifier.Stage

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives every stage's purpose in run order and why contact runs last.

## @evidence contracts/development/design.md#principled-representation

A closed literal union fixes one stage order for every entity; the runtime list of the same order is `AutoMovieEngineMotionStack.STAGES`, since the interface package holds no values.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The seven stages are the ones the authoring owners use; a new stage is an additive member and a change to the stack's order.

# src/motion/IAutoMovieMotionModifier.ts#IAutoMovieMotionModifier.IPrepare

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the record as what `prepare` reads.

## @evidence contracts/development/design.md#principled-representation

A props record lets an entity widen the reader (the human reader takes resolution and evaluation arguments) without changing the method's arity.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It carries only the reader of the pose so far.

# src/motion/IAutoMovieMotionModifier.ts#IAutoMovieMotionModifier.IPrepare.before

## @evidence contracts/development/common.md#meaningful-documentation

The comment states which writers the pose so far includes, its argument's unit and what it returns.

# src/motion/IAutoMovieMotionModifier.ts#IAutoMovieMotionModifier.IWrite

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the record as what `write` reads.

## @evidence contracts/development/design.md#principled-representation

The pose at this second, the second and the reader at any second are the whole input of a stateless write.

## @evidence contracts/development/design.md#minimal-and-owned-surface

An entity adds its own evaluation context by extension (`IAutoMovieMotionHumanModifier.IWrite`).

# src/motion/IAutoMovieMotionModifier.ts#IAutoMovieMotionModifier.IWrite.posture

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it is the pose so far at this second.

# src/motion/IAutoMovieMotionModifier.ts#IAutoMovieMotionModifier.IWrite.seconds

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit and origin, seconds since the action's start.

# src/motion/IAutoMovieMotionModifier.ts#IAutoMovieMotionModifier.IWrite.before

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it reads the pose so far at any second, with the argument's unit.

# src/motion/IAutoMovieMotionModifier.ts#IAutoMovieMotionModifier.IStack

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the record is one second of a stack: the modifiers in run order over the pose the exclusive writers left, and how a modifier writes and blends.

## @evidence contracts/development/design.md#principled-representation

`write` and `blend` are supplied by the entity, so the engine's loop needs no knowledge of a pose's structure, and a human write can carry its evaluation context through the closure.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It is the props of `AutoMovieEngineMotionStack.apply` and nothing more.

# src/motion/IAutoMovieMotionModifier.ts#IAutoMovieMotionModifier.IStack.modifiers

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the list is in run order and names the owner that orders it.

# src/motion/IAutoMovieMotionModifier.ts#IAutoMovieMotionModifier.IStack.posture

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it is the pose before the first modifier at this second.

# src/motion/IAutoMovieMotionModifier.ts#IAutoMovieMotionModifier.IStack.seconds

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit and origin, seconds since the action's start.

# src/motion/IAutoMovieMotionModifier.ts#IAutoMovieMotionModifier.IStack.count

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it counts the modifiers that run from the first, all when absent; a modifier's reader of the pose so far is the stack with its own index as the count.

# src/motion/IAutoMovieMotionModifier.ts#IAutoMovieMotionModifier.IStack.write

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what the callback returns and documents each argument.

# src/motion/IAutoMovieMotionModifier.ts#IAutoMovieMotionModifier.IStack.blend

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it moves the pose so far toward the target on the modifier's channels by a weight in (0, 1], and documents each argument.

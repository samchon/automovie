# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IPull

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it is a pull through grips exerted by the acting performer on a partner, and the template names the phases' instants.

## @evidence contracts/development/design.md#principled-representation

The partner, its grip sites, the puller's frame, the direction, the force and two instants fix both the records on the partner and the puller's lean.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Eight fields, each read by `AutoMovieMotionHumanForce.pull`.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IPull.phases

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the act's phases.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IPull.subject

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the pulled partner and that it is another performer.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IPull.sites

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the sites are on the partner and the pull is spread equally over them.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IPull.at

## @evidence contracts/development/common.md#meaningful-documentation

The comment states where the reaction acts on the puller, with examples.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IPull.direction

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the frame, that it is horizontal and on the partner, and its unit length.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IPull.force

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit, that it is the total over the sites, and the sign.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IPull.from

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the pull starts at this instant.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IPull.to

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the pull ends at this instant, after `from`.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IUnbalance

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it is the pull that breaks a partner's base at a declared instant, names kuzushi, and the template names the phases' instants.

## @evidence contracts/development/design.md#principled-representation

The force is not a field: the owner reads it from the partner's mass, pendulum and base and the declared instant, so the author states only when the base breaks.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Seven fields: `IPull`'s without the force, with the break instant in place of the end.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IUnbalance.phases

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the act's phases.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IUnbalance.subject

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the pulled partner and that it is another performer.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IUnbalance.sites

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the sites are on the partner and the pull is spread equally over them.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IUnbalance.at

## @evidence contracts/development/common.md#meaningful-documentation

The comment states where the reaction acts on the puller.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IUnbalance.direction

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the frame, that it is horizontal and on the partner, and its unit length.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IUnbalance.from

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the pull starts at this instant.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IUnbalance.until

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the base breaks and the pull ends at this instant, after `from`.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.Outcome

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the two answers to a pull.

## @evidence contracts/development/design.md#principled-representation

A closed literal union: the forces decide between the two by one inequality, so neither carries data of its own.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two literals; a throw is a separate command on a drawn body, not a third answer.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IRespond

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it is a pulled body's answer to the forces on it, and the template names the phases' instants.

## @evidence contracts/development/design.md#principled-representation

The pull is read from the body's own forces, so the props carry only the window and an optional stated outcome the owner checks.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Three required fields and one optional.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IRespond.phases

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the act's phases.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IRespond.from

## @evidence contracts/development/common.md#meaningful-documentation

The comment states which forces are answered and from when.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IRespond.to

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the answer ends at this instant, after `from`.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IRespond.outcome

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that a stated outcome is checked against the forces, and how the forces decide it when absent.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IResponseProps

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what the reader reads: the answer's start and, for a throw, the fulcrum.

## @evidence contracts/development/design.md#principled-representation

The start is a number of seconds, since a law reads it before its phases exist; the outcome and the fulcrum are the respond and pivot props it previews.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One required field and two optional.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IResponseProps.from

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit and the clock.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IResponseProps.outcome

## @evidence contracts/development/common.md#meaningful-documentation

The comment states the default: decided by the forces.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IResponseProps.pivot

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it is the throw, read when the drawn body is turned over a fulcrum.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IResponse

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the instants are read before planning, in seconds since the answer's start, so a law sizes its phases.

## @evidence contracts/development/design.md#principled-representation

Each instant is the mechanics' own: the pendulum time, the break and the throw's release and landing; the throw's two are absent without one.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Five required fields and two optional.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IResponse.outcome

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the outcome.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IResponse.onset

## @evidence contracts/development/common.md#meaningful-documentation

The comment states when the pull opens relative to the start.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IResponse.ends

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it is when the pull ends: the first of its forces to end.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IResponse.braced

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the counter-lean is full one pendulum time past the onset.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IResponse.broken

## @evidence contracts/development/common.md#meaningful-documentation

The comment states when the base breaks and the value for a resisted body.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IResponse.release

## @evidence contracts/development/common.md#meaningful-documentation

The comment states when the thrown body leaves the fulcrum and when it is absent.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IResponse.land

## @evidence contracts/development/common.md#meaningful-documentation

The comment states when the thrown body lands and when it is absent.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IFulcrum

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it is the thrower's region a drawn body turns over.

## @evidence contracts/development/design.md#principled-representation

The thrower and two regions fix the swing's pivot and the bearing contact; the pivot is read where the performance places the thrower.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two required fields and one optional.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IFulcrum.by

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the thrower.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IFulcrum.fulcrum

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the thrower's region, with an example.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IFulcrum.on

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the thrown body's bearing region and its default.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IPivot

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it turns a drawn body over the fulcrum and throws it, and the template names the phases' instants.

## @evidence contracts/development/design.md#principled-representation

The throw starts at the break of the answer that began at `from`, so the props name that start and the fulcrum, never the break itself.

## @evidence contracts/development/design.md#minimal-and-owned-surface

`IFulcrum`'s fields with the phases and one instant.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IPivot.phases

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the act's phases.

# src/motion/IAutoMovieMotionHumanForce.ts#IAutoMovieMotionHumanForce.IPivot.from

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it is the answer's start, `respond`'s `from`.

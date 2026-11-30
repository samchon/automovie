# src/motion/IAutoMovieMotionHumanDuck.ts#IAutoMovieMotionHumanDuck.IEdge

## @evidence contracts/development/design.md#principled-representation

An edge is a rigid frame whose +Y is the underside's outward normal, pointing down toward the head, and whose +X runs along the edge. Every site frame already points +Y outward, so a lintel's or a roof rail's site is passed as it is, and a goal's contact alignment and a frame target read the edge alike. The plane the head stays below is the frame's origin square to +Y, so no separate point, normal and direction can disagree.

## @evidence contracts/development/design.md#minimal-and-owned-surface

An alias of `IAutoMovieRigidTransform`; it adds no field.

# src/motion/IAutoMovieMotionHumanDuck.ts#IAutoMovieMotionHumanDuck.IDepth

## @evidence contracts/development/design.md#principled-representation

How far one posture must duck is fixed by that posture, the edge and the gap kept below it. The margin is required here because `depth` is a pure solver; the authoring command reads the defaults key `duck.margin` when its own margin is absent.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The posture, the edge and one margin in metres.

# src/motion/IAutoMovieMotionHumanDuck.ts#IAutoMovieMotionHumanDuck.IDuck

## @evidence contracts/development/design.md#principled-representation

A duck is the bow first and the drop only when the full bow does not clear, so the result is the bow's share of the bowing joints' remaining flexion and the pelvis drop in metres, zero while the bow alone passes.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One share and one drop.

# src/motion/IAutoMovieMotionHumanDuck.ts#IAutoMovieMotionHumanDuck.IUnder

## @evidence contracts/development/design.md#principled-representation

A pass under an edge names the phase instants the root goes under and comes clear, like every authoring prop, and the edge as a live frame target read at every second, so a car that rolls carries its rail. The margin and the lead default to `duck.margin` and `duck.lead`, so a law states them only with a cited reason.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The phases, the edge target, two instants and the optional margin and lead.

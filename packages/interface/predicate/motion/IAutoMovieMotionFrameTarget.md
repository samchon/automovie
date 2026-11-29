# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states what a frame target names (the world, a root, a site, a link, an offset, a default place, the surface under a point, a held prop), that it is a reference read at the sampled second rather than a copied value, that any placed entity may carry it, and the axis convention of the frame it reads: origin at the contact, +Y the outward normal, +X the site's own.

## @evidence contracts/development/design.md#principled-representation

A tagged union of named variants, one per thing a frame can be attached to, each carrying only what names that thing. The literal `type` discriminates them, so a reader switches exhaustively. The entity is a subject string, not a human type, so an animal's, a vehicle's or a prop's frame is named the same way as a performer's.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The type reuses `IAutoMovieRigidTransform`, `IAutoMovieVector3`, `AutoMovieHumanSide` and the default places of `IAutoMovieMotionHumanTarget`. Reading belongs to the engine's frame evaluator for the entity subset and to the motions frame owner for the human variants; the legacy `IAutoMovieMotionTarget` stays for screenplay input and converts through that owner.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.IEntity

## @evidence contracts/development/common.md#meaningful-documentation

The comment states which variants any entity reader resolves without a human owner, that the engine's frame reader takes only these, and that the human owner resolves the others to one of them first.

## @evidence contracts/development/design.md#principled-representation

The subset is the closed union an engine kernel can evaluate from entity readers alone; its offset is typed `IOffset<IEntity>`, so an engine-safe offset never wraps a human-only variant.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It declares no new record, only the subset of the union's own variants.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.IWorld

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the frame is fixed in the world.

## @evidence contracts/development/design.md#principled-representation

A fixed frame is its transform alone; it carries no entity.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It holds one `IAutoMovieRigidTransform`.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.IWorld.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of the world variant.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.IWorld.transform

## @evidence contracts/development/common.md#meaningful-documentation

The world frame, in world metres.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.IRoot

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what a root is for a performer (the posture root turned by yaw, pitch and roll) and for a prop, a vehicle or an animal (its placed frame).

## @evidence contracts/development/design.md#principled-representation

A root needs only the entity it belongs to; an absent entity names the acting performer.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It holds one optional subject.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.IRoot.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of the root variant.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.IRoot.entity

## @evidence contracts/development/common.md#meaningful-documentation

The entity's subject; the acting performer when absent.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.ISite

## @evidence contracts/development/common.md#meaningful-documentation

The comment names what a site may be: a prop's affordance, a contact site or a performer's body region.

## @evidence contracts/development/design.md#principled-representation

A site is an entity and an id on it, the same pair for an affordance and a body region, so one reader answers both.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It holds an optional subject and the site's id.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.ISite.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of the site variant.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.ISite.entity

## @evidence contracts/development/common.md#meaningful-documentation

The entity's subject; the acting performer when absent.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.ISite.site

## @evidence contracts/development/common.md#meaningful-documentation

The affordance id, contact id or touch site id on that entity.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.ILink

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that a link is a humanoid bone or a link of any articulated rig.

## @evidence contracts/development/design.md#principled-representation

A link is an entity and a link id of its rig; the id is a string, so a non-human rig's links are named the same way.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It holds an optional subject and the link's id.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.ILink.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of the link variant.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.ILink.entity

## @evidence contracts/development/common.md#meaningful-documentation

The entity's subject; the acting performer when absent.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.ILink.link

## @evidence contracts/development/common.md#meaningful-documentation

The link's id, an `AutoMovieHumanoidBone` for a performer.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.IOffset

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the frame is fixed relative to another target's frame.

## @evidence contracts/development/design.md#principled-representation

An offset is a base target and a transform. Its type parameter lets the entity subset hold offsets of entity targets only, and `axes` states in which axes the transform applies rather than leaving a world-axes offset to be computed by each law.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It holds the base, one transform and the optional axes.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.IOffset.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of the offset variant.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.IOffset.of

## @evidence contracts/development/common.md#meaningful-documentation

The target the offset is taken from.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.IOffset.transform

## @evidence contracts/development/common.md#meaningful-documentation

The offset in metres, in `of`'s frame or along the world axes from its origin, as `axes` states.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.IOffset.axes

## @evidence contracts/development/common.md#meaningful-documentation

The axes the transform is in: `of` (the default) applies it in the base's frame; `world` runs its translation along the world axes from the base's origin and composes its rotation after the base's, with the cases it serves named.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.IPlace

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the place is a default place in the acting performer's proportions.

## @evidence contracts/development/design.md#principled-representation

A place is named, not measured: the frame owner places it from the body's proportions, so a law states no lengths.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It holds the place's name and an optional side.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.IPlace.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of the place variant.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.IPlace.name

## @evidence contracts/development/common.md#meaningful-documentation

The place, one of `IAutoMovieMotionHumanTarget.Name`.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.IPlace.side

## @evidence contracts/development/common.md#meaningful-documentation

The side a place by one arm is taken on; the place's own or the midline when absent.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.ISurface

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the frame is where a point's vertical meets the support surface, its +Y the surface's normal.

## @evidence contracts/development/design.md#principled-representation

A surface is named by the point above it, so a law needs no knowledge of what floor, deck or terrain bears there.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It holds one world point.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.ISurface.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of the surface variant.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.ISurface.under

## @evidence contracts/development/common.md#meaningful-documentation

The point whose vertical meets the surface, in world metres.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.IHeld

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the frame is a held prop's, read from the holding hand and its custody offset.

## @evidence contracts/development/design.md#principled-representation

A held prop is named by the prop alone; which hand holds it and with what offset is the performance's custody, not the law's.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It holds the prop's subject.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.IHeld.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of the held variant.

# src/motion/IAutoMovieMotionFrameTarget.ts#IAutoMovieMotionFrameTarget.IHeld.prop

## @evidence contracts/development/common.md#meaningful-documentation

The held prop's subject.

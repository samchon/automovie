# src/motion/IAutoMovieMotionHumanFrame.ts#IAutoMovieMotionHumanFrame

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the frame is a performer's horizontal frame: an origin in world metres and a yaw in degrees about +Y, zero facing +Z, with the local axes named.

## @evidence contracts/development/design.md#principled-representation

A floor frame is a point and a heading, the two quantities a law places a performer by on the ground plan.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One point and one angle.

# src/motion/IAutoMovieMotionHumanFrame.ts#IAutoMovieMotionHumanFrame.origin

## @evidence contracts/development/common.md#meaningful-documentation

The origin, world metres.

# src/motion/IAutoMovieMotionHumanFrame.ts#IAutoMovieMotionHumanFrame.yaw

## @evidence contracts/development/common.md#meaningful-documentation

The heading about +Y, degrees.

# src/motion/IAutoMovieMotionHumanFrame.ts#IAutoMovieMotionHumanFrame.IAt

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the props read a frame target at one second.

## @evidence contracts/development/design.md#principled-representation

A read is a target, a second, the reader of the acting performer's posture so far and a reaction delay for another performer, so the same read serves a goal, a warp and a look.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One target, one second and two optional readers' settings.

# src/motion/IAutoMovieMotionHumanFrame.ts#IAutoMovieMotionHumanFrame.IAt.target

## @evidence contracts/development/common.md#meaningful-documentation

The target read.

# src/motion/IAutoMovieMotionHumanFrame.ts#IAutoMovieMotionHumanFrame.IAt.seconds

## @evidence contracts/development/common.md#meaningful-documentation

Seconds since the action's start.

# src/motion/IAutoMovieMotionHumanFrame.ts#IAutoMovieMotionHumanFrame.IAt.before

## @evidence contracts/development/common.md#meaningful-documentation

The acting performer's posture so far at an action second, with the carrier's or the entry posture standing in when absent.

# src/motion/IAutoMovieMotionHumanFrame.ts#IAutoMovieMotionHumanFrame.IAt.delay

## @evidence contracts/development/common.md#meaningful-documentation

Seconds earlier another performer is read, a reaction delay, never applied to the acting performer or a prop.

# src/motion/IAutoMovieMotionHumanFrame.ts#IAutoMovieMotionHumanFrame.IRelative

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the props express one target in another's frame at a second.

## @evidence contracts/development/design.md#principled-representation

Two targets read at one second on one posture so far, so the relative frame is consistent.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two targets, one second and the optional posture reader.

# src/motion/IAutoMovieMotionHumanFrame.ts#IAutoMovieMotionHumanFrame.IRelative.target

## @evidence contracts/development/common.md#meaningful-documentation

The target expressed.

# src/motion/IAutoMovieMotionHumanFrame.ts#IAutoMovieMotionHumanFrame.IRelative.in

## @evidence contracts/development/common.md#meaningful-documentation

The target whose frame it is expressed in.

# src/motion/IAutoMovieMotionHumanFrame.ts#IAutoMovieMotionHumanFrame.IRelative.seconds

## @evidence contracts/development/common.md#meaningful-documentation

Seconds since the action's start.

# src/motion/IAutoMovieMotionHumanFrame.ts#IAutoMovieMotionHumanFrame.IRelative.before

## @evidence contracts/development/common.md#meaningful-documentation

The acting performer's posture so far, as `IAt.before`.

# src/motion/IAutoMovieMotionHumanFrame.ts#IAutoMovieMotionHumanFrame.IHit

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the props cast a ray onto a body's colliders at one second and names the contacts it serves: a hand on the trunk, a cheek on a shoulder, a palm on a partner's back.

## @evidence contracts/development/design.md#principled-representation

A ray is a start, a direction and a length; the body is named by its subject and optionally narrowed to some links, so a hand reaching the trunk passes an arm in the way; the read takes a second, the posture so far and a delay as every frame read does.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It reuses `IAutoMovieVector3` and `AutoMovieHumanoidBone`; the ray's length is named `distance` so it is not confused with the `Reach` owner or the `reach` refusal kind.

# src/motion/IAutoMovieMotionHumanFrame.ts#IAutoMovieMotionHumanFrame.IHit.entity

## @evidence contracts/development/common.md#meaningful-documentation

The performer whose body is hit; the acting performer when absent.

# src/motion/IAutoMovieMotionHumanFrame.ts#IAutoMovieMotionHumanFrame.IHit.from

## @evidence contracts/development/common.md#meaningful-documentation

The ray's start in world metres, outside the body.

# src/motion/IAutoMovieMotionHumanFrame.ts#IAutoMovieMotionHumanFrame.IHit.direction

## @evidence contracts/development/common.md#meaningful-documentation

The ray's direction in the world, any non-zero vector.

# src/motion/IAutoMovieMotionHumanFrame.ts#IAutoMovieMotionHumanFrame.IHit.distance

## @evidence contracts/development/common.md#meaningful-documentation

The ray's length in metres, positive; 1 when absent.

# src/motion/IAutoMovieMotionHumanFrame.ts#IAutoMovieMotionHumanFrame.IHit.links

## @evidence contracts/development/common.md#meaningful-documentation

The links whose colliders the ray may meet; every collider of the body when absent.

# src/motion/IAutoMovieMotionHumanFrame.ts#IAutoMovieMotionHumanFrame.IHit.seconds

## @evidence contracts/development/common.md#meaningful-documentation

Seconds since the action's start.

# src/motion/IAutoMovieMotionHumanFrame.ts#IAutoMovieMotionHumanFrame.IHit.before

## @evidence contracts/development/common.md#meaningful-documentation

The acting performer's posture so far, as `IAt.before`.

# src/motion/IAutoMovieMotionHumanFrame.ts#IAutoMovieMotionHumanFrame.IHit.delay

## @evidence contracts/development/common.md#meaningful-documentation

A reaction delay for another performer, as `IAt.delay`.

# src/motion/IAutoMovieMotionHumanFrame.ts#IAutoMovieMotionHumanFrame.IOf

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the props convert a legacy target parameter to a frame target.

## @evidence contracts/development/design.md#principled-representation

A legacy target and how a floor point is faced are all the conversion needs.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One target and one optional facing.

# src/motion/IAutoMovieMotionHumanFrame.ts#IAutoMovieMotionHumanFrame.IOf.target

## @evidence contracts/development/common.md#meaningful-documentation

The legacy target.

# src/motion/IAutoMovieMotionHumanFrame.ts#IAutoMovieMotionHumanFrame.IOf.facing

## @evidence contracts/development/common.md#meaningful-documentation

`entry` yaws a floor frame to the acting performer's entry heading; the world's axes when absent.

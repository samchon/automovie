# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.Source

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what carries a weapon and that the union grows by additive variants, naming the held blade as the next.

## @evidence contracts/development/design.md#principled-representation

A closed union of tagged variants, so a reader switches on `type` and a new carrier is an additive axis.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It has one variant today, the limb, because only limb weapons are implemented; a variant is added with its implementation.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.ILimb

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the three capsules of an arm and of a leg and that their radii are the body's girths at each joint.

## @evidence contracts/development/design.md#principled-representation

The limb alone fixes the chain: its segments and girths come from the body, so the variant carries nothing else.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One discriminant and one limb.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.ILimb.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of the limb variant.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.ILimb.limb

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the striking limb.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IOffer

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it offers a weapon over a window of the act, and the template names the phases' instants.

## @evidence contracts/development/design.md#principled-representation

The window is two instants of the act's phases, so the weapon moves on the act's clock; the weapon and the optional record complete the offer.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Four fields and one optional reader; the settling tail is a default of the owner, not a prop.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IOffer.phases

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the act's phases, whose instants the window names.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IOffer.weapon

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the weapon offered.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IOffer.from

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the weapon becomes live at this instant, usually the strike's launch.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IOffer.to

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it is the planned contact and that the weapon stays live a settling tail past it, and why: a late contact is still found.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IOffer.record

## @evidence contracts/development/common.md#meaningful-documentation

The comment states when the record is read (after the performance resolves its contacts) and when it is absent, and the tag gives its return.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IFeint

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the props re-time a strike's delivery as a feint.

## @evidence contracts/development/design.md#principled-representation

A delivery time and a share fix the shown end and the equal return, which is all the feint's phases need.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two numbers.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IFeint.delivery

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit and the sign.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IFeint.share

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the open range (0, 1).

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IDefend

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it decides a defence against one strike.

## @evidence contracts/development/design.md#principled-representation

The strike's timing, the defence's own movement time and an optional forced outcome are the inputs of the timing law the owner documents; the defender's skill and seeded stream come from the context.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One record, one number and one optional outcome.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IDefend.attack

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the strike's timing.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IDefend.movement

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit and the sign.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IDefend.forced

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it is the author's outcome and the default when absent: drawn from the defender's skill.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IAttack

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it is a strike's timing as a defence reads it.

## @evidence contracts/development/design.md#principled-representation

The launch, the contact, the telegraph and the allowed stretch fix the defender's margin and the band a forced outcome may move the attack in.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Three numbers and one optional pair.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IAttack.launch

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit and the clock (film seconds).

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IAttack.hit

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit, the clock and the order (after the launch).

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IAttack.telegraph

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what it measures and its range [0, 1].

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IAttack.stretch

## @evidence contracts/development/common.md#meaningful-documentation

The comment states the order (low then high), that the band contains 1, and the default (none).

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

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.Outcome

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the five ways a strike's contact is decided, one line each, so an author picks the outcome without reading the variants.

## @evidence contracts/development/design.md#principled-representation

A closed union of tagged variants: a field that means something for one outcome only (a feint's share, a miss's clearance) lives on that variant, so it can neither be written without its outcome nor omitted with it.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Five variants: a hit as `land` or `stop`, a graze, a miss and a feint; two carry one number each. A stopped weapon's ride on a receding surface is part of `stop`, because the owner's one ride mechanism ends it when the limb's own recoil withdraws.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.ILand

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the contact is the author's, that no weapon is offered, and when to choose it (a stage slap, a pulled punch, a cut stopped at a placed parry).

## @evidence contracts/development/design.md#principled-representation

A choreographed contact needs nothing but its tag: the strike's own target and instants fix it.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One discriminant.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.ILand.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of the land variant.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IStop

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the limb is offered through `offer`, that the performance commits the first surface it meets, the ride on a receding surface and when it ends, what happens when it meets nothing, and that only a limb effector can be offered.

## @evidence contracts/development/design.md#principled-representation

The performance resolves the contact jointly, so the variant carries no geometry of its own.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One discriminant.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IStop.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of the stop variant.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IGraze

## @evidence contracts/development/common.md#meaningful-documentation

The comment states where the effector passes (one effector width beside the aim), that it follows through without stopping, and that no weapon is offered.

## @evidence contracts/development/design.md#principled-representation

The glancing offset follows from the effector's own width, so the variant carries only its tag.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One discriminant.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IGraze.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of the graze variant.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IMiss

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it is the stage blow that passes clear, the `passed` event a partner's reaction reads, and that a real exchange's miss is a `stop` that meets nothing instead.

## @evidence contracts/development/design.md#principled-representation

The clearance is the one quantity a stage miss is staged by, so it is the variant's only field.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One discriminant and one number.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IMiss.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of the miss variant.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IMiss.clearance

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit, the sign and where the gap is measured, with the stage practice's published distances and their sources.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IFeintOutcome

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the delivery is shown in part along the strike's line and withdrawn, that no weapon is offered, and the `shown` event.

## @evidence contracts/development/design.md#principled-representation

The share is the feint's only free quantity: the delivery's timing is the strike's own. It is named apart from `IFeint`, the props that re-time a delivery as a feint's phases.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One discriminant and one number.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IFeintOutcome.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of the feint variant.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IFeintOutcome.share

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the open range (0, 1) and two examples of what a share shows.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IStrike

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what a strike is, the part it returns (channels, weapon, event, record, defaults), every refusal with its fix, the variation and the sources; the template names the phases' instants.

## @evidence contracts/development/design.md#principled-representation

The limb, the target, the outcome, the cited peak range and three instants fix the strike; the surface, the direction, the impact share, the bend, the wind-up and the aim refine it with stated defaults. The path is `AutoMovieMotionHumanReach.strike`'s and the weapon `offer`'s, so none of their fields is repeated here.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Seven required fields and six optional ones, each read by the owner.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IStrike.phases

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the act's phases, whose instants the strike names.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IStrike.limb

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the striking limb.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IStrike.effector

## @evidence contracts/development/common.md#meaningful-documentation

The comment lists the surfaces of a limb an author may name, a held weapon's site on an arm among them, and the default.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IStrike.target

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the three kinds of target and that it is read live until `at`.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IStrike.outcome

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it decides the contact.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IStrike.peak

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit, that it is the law's cited novice-to-elite range on the speed axis, and a cited example.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IStrike.from

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the strike launches at this instant.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IStrike.at

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it is the planned contact and the act's decisive instant, and what it means for a feint.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IStrike.to

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the effector is back at this instant and where.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IStrike.through

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the frame, the unit length, the default (straight on) and two examples.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IStrike.impact

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the range (0, 1], why a strike lands fast, and the default's two defaults keys by limb with their values and sources.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IStrike.bend

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the joint, two cited examples and the default.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IStrike.windup

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what the wind-up stages, with examples, and the default.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IStrike.aim

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit, the plane, the default and that the record reports it.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IAim

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the plane: the target frame's X and Z, square to its outward normal.

## @evidence contracts/development/design.md#principled-representation

A landing offset lies on the surface, so two coordinates fix it and a normal component cannot be written.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two numbers.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IAim.x

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the axis and the unit.

# src/motion/IAutoMovieMotionHumanWeapon.ts#IAutoMovieMotionHumanWeapon.IAim.z

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the axis and the unit.

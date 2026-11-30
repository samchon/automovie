# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what a law written on these contracts contains (no motion math), where its parts come from and who composes them.

## @evidence contracts/development/design.md#principled-representation

A namespace of companion types groups the part, the act, the law, the lean and the attachments that only make sense together.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It declares data shapes only; `AutoMovieMotionHumanAuthoring` owns `law` and `act`.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IPart

## @evidence contracts/development/common.md#meaningful-documentation

The comment lists every contribution a part carries and states that only authoring commands build parts.

## @evidence contracts/development/design.md#principled-representation

One record for every command lets `act` compose any mix of owners without knowing them; every field is a list, so a part that contributes nothing to one concern leaves it empty.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Each field is the input of one composition step: primitives, modifiers, events, claims, the defaults report, the trunk's lean and the plan's attachment records.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IPart.primitives

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that they are exclusive and when the composition refuses them.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IPart.modifiers

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that they are weighted and the order they run in.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IPart.events

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives examples and the unit, shares of the duration.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IPart.claims

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit and origin of the windows and the refusal a doubled slot gets.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IPart.defaults

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that each use records a default the part read and the value used.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IPart.leans

## @evidence contracts/development/common.md#meaningful-documentation

The comment states how the act turns every part's goals into one lean, names the owner, and says when the list is empty.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IPart.attachments

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the kinds of attachment and that the plan records them.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IPart.weapons

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what the weapons are offered to and the default, none.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IPart.variations

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what the entries report, the owner that reads them and the default.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IPart.flight

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the owner command that plans it, the plan field it reaches, the limit of one per act and the default.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IPart.limits

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the owner command that narrows the ranges, states that every fit honours them, and the default.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IPart.ends

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what the base is, gives an example, where the plan reports it, that parts naming one name the same, and the default.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IPart.contacts

## @evidence contracts/development/common.md#meaningful-documentation

The comment states which windows these are, gives examples, their unit, where the act puts them, and the default.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IAct.yields

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what the field withholds or grants, gives an example, where the plan reports it, and the default.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IPart.forces

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what the forces are, gives an example and its owner command, that each names its subject, their clock and bound, where the performance delivers them, and the default.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.ILimit

## @evidence contracts/development/common.md#meaningful-documentation

The comment states the unit and axes of the ranges and that overlapping windows on one joint intersect.

## @evidence contracts/development/design.md#principled-representation

Ranges per joint over a window in action seconds are what a fit needs to clamp within while it fits, so a narrowing never breaks a contact after the fit.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It reuses the limits owner's joint record and adds only the window.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.ILimit.joints

## @evidence contracts/development/common.md#meaningful-documentation

The comment names them as the narrowed joints and their ranges.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.ILimit.from

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit and origin.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.ILimit.to

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit and origin and the order against `from`.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IWeapon

## @evidence contracts/development/common.md#meaningful-documentation

The comment defines the free course, states that the capsules show the strike as thrown, and describes what happens after a committed stop, including the rule that a modifier's `prepare` is idempotent.

## @evidence contracts/development/design.md#principled-representation

The capsules are a function of the free course, so a weapon's sweep never reads the ride its own stop causes; the stop and the record are callbacks because the performance resolves contacts across performers after every plan is made.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The record carries the existing capsule, contact and strike-record types; contact resolution stays in the performance.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IWeapon.rides

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the names are of the act's modifiers that ride the weapon after its stop.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IWeapon.capsules

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what the reader passed in excludes, its unit and origin, and the uniqueness of the returned ids.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IWeapon.stop

## @evidence contracts/development/common.md#meaningful-documentation

The comment states which contacts the weapon receives and their order.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IWeapon.record

## @evidence contracts/development/common.md#meaningful-documentation

The comment states when the record exists, where the plan reports it, and that one weapon of an act carries one at most.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.ILean

## @evidence contracts/development/common.md#meaningful-documentation

The comment states the lean's profile over the four seconds, their origin and their order.

## @evidence contracts/development/design.md#principled-representation

Seconds rather than instants let any command state its window after it has resolved its phases, and `at`/`until` separate the ramp from the held reach, so the reach can contact at `at`.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It carries the goal and its window only; the lean's solution belongs to `AutoMovieMotionHumanTrunk`.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.ILean.goal

## @evidence contracts/development/common.md#meaningful-documentation

The comment names it as the goal kept within reach.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.ILean.from

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the lean leaves 0 here, as the reach opens.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.ILean.at

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the goal must be within reach from this second.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.ILean.until

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it is the last held second and its default, `to`.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.ILean.to

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the lean is back at 0 here.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IAct

## @evidence contracts/development/common.md#meaningful-documentation

The comment names it as what an authored action is made of.

## @evidence contracts/development/design.md#principled-representation

Phases, a base and parts are the three inputs the two-tier composition needs; the decisive instant is optional because not every action has one.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It holds no derived values; `act` derives the plan from it.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IAct.phases

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that their clock is the plan's.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IAct.base

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what the base supplies and that it lasts as long as the phases.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IAct.parts

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that their order is free and that modifiers keep list order within a stage.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IAct.decisive

## @evidence contracts/development/common.md#meaningful-documentation

The comment states when it is given, what it names, and that the plan reports it as its contact.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IAct.physical

## @evidence contracts/development/common.md#meaningful-documentation

The comment states the unit, the plan field it reaches, what the window means and the default.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.ILaw

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that an authored law is an action law whose plan returns an act, and that every other member carries over.

## @evidence contracts/development/design.md#principled-representation

Deriving the type from the action law by omitting `plan` keeps every hook (overlay, carrier, balance, readers) in step with the action law without restating them.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It replaces one member, `plan`.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.ILaw.discipline

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what the discipline carries, how commands reach it and the default.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.ILaw.plan

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what it plans and who composes the act it returns.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.Attachment

## @evidence contracts/development/common.md#meaningful-documentation

The comment names each kind and the plan field it reaches, and that an act wields one tool at most.

## @evidence contracts/development/design.md#principled-representation

Each variant is the plan's existing record with a literal `type`, so `act` passes records through without translation and the union is discriminated.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It covers the plan's existing attachment records; a bond joins when its plan record exists.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IHold

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the record and the plan field it reaches.

## @evidence contracts/development/design.md#principled-representation

It is the plan's hold record with a tag.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It adds only the tag.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IHold.type

## @evidence contracts/development/common.md#meaningful-documentation

The comment marks it as the variant's tag.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IWear

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the record and the plan field it reaches.

## @evidence contracts/development/design.md#principled-representation

It is the plan's wear record with a tag.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It adds only the tag.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IWear.type

## @evidence contracts/development/common.md#meaningful-documentation

The comment marks it as the variant's tag.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IMount

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the record and the plan field it reaches.

## @evidence contracts/development/design.md#principled-representation

It is the plan's mount record with a tag.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It adds only the tag.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IMount.type

## @evidence contracts/development/common.md#meaningful-documentation

The comment marks it as the variant's tag.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IDrive

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the record and the plan field it reaches.

## @evidence contracts/development/design.md#principled-representation

It is the plan's drive record with a tag.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It adds only the tag.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.IDrive.type

## @evidence contracts/development/common.md#meaningful-documentation

The comment marks it as the variant's tag.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.ITool

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the record, the plan field it reaches and its limit of one per act.

## @evidence contracts/development/design.md#principled-representation

It is the plan's wielded-tool record with a tag.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It adds only the tag.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.ITool.type

## @evidence contracts/development/common.md#meaningful-documentation

The comment marks it as the variant's tag.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.ILaunch

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the plan field it reaches, gives examples, and explains why the record comes from a resolver: its point and velocity exist only on the composed posture.

## @evidence contracts/development/design.md#principled-representation

A resolver over the composed reader keeps the record exact to the posture the act shows, with the prop and second stated up front for review.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It returns the existing launch record; the act only calls it once.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.ILaunch.type

## @evidence contracts/development/common.md#meaningful-documentation

The comment marks it as the variant's tag.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.ILaunch.prop

## @evidence contracts/development/common.md#meaningful-documentation

The comment names it as the prop set flying.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.ILaunch.seconds

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit and origin and what happens then.

# src/motion/IAutoMovieMotionHumanAuthoring.ts#IAutoMovieMotionHumanAuthoring.ILaunch.resolve

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what it returns, what it may read and why, and the reader's unit and origin.

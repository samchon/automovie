# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases

## @evidence contracts/development/common.md#meaningful-documentation

The comment states why every channel reads one set of phases (the parts, a held prop and a partner move on the same instants) and that instants are named, never written as shares, with `start` and `end` always present.

## @evidence contracts/development/design.md#principled-representation

The instant type parameter makes a misspelt instant a compile error for phases whose names are known, and defaults to any string for phases read over another plan's events.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The interface is the entity-agnostic reader; the human instance (`IAutoMovieMotionHumanPhases`) adds only its specifications, and the clock it wraps stays `IAutoMovieMotionClock`.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.clock

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it is the action clock the phases lay out.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.duration

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit, seconds.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.at

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what is returned and in which unit and origin.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.share

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the profile with its source and gives the values before, at and after the window.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.linear

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the uniform profile's values before, inside and after the window.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.events

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what the events are, their unit (shares), their order, and which instants are left out.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.influence

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what is built from which instants and every condition that refuses it.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.shape

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives examples of a shape, its value before the first key, after the last and between keys with the profile's source, the rest at each key, the step at one instant and every refusal.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.IShape

## @evidence contracts/development/common.md#meaningful-documentation

The comment names it as a scalar keyed at instants.

## @evidence contracts/development/design.md#principled-representation

Keys stated at instants move with the phases' timing, so a shape stays on its action's beats under any manner.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It holds the keys only; the profile between them is fixed by `shape`.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.IShape.keys

## @evidence contracts/development/common.md#meaningful-documentation

The comment states their order and that at least one is given.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.IKey

## @evidence contracts/development/common.md#meaningful-documentation

The comment names it as a value at an instant.

## @evidence contracts/development/design.md#principled-representation

An instant and a number are the whole key; the scalar's unit is the caller's.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It carries the two fields.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.IKey.at

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the value is reached at this instant.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.IKey.value

## @evidence contracts/development/common.md#meaningful-documentation

The comment states the value's unit is the scalar's own, with an example.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.IKey.through

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what passing through means, the default, and that the first and last keys always rest.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.Length

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the three forms of a length.

## @evidence contracts/development/design.md#principled-representation

A union of seconds, a tagged cycle span and a tagged end second keeps plain lengths plain while letting a phase lock to a published cycle or to a second.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Entity-specific timings (a person's aimed or transported movement) extend the union in the entity's instance.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.IAt

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what pins the phase, gives two uses, and says the manner never varies it, so earlier phases absorb their variation.

## @evidence contracts/development/design.md#principled-representation

A pinned end second, rather than a length, keeps the contact on its second whatever the earlier phases' drawn lengths.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It carries the second and its tag.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.IAt.type

## @evidence contracts/development/common.md#meaningful-documentation

The comment marks it as the variant's tag.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.IAt.seconds

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit and origin and the order against the phase's opening.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.ICycleSpan

## @evidence contracts/development/common.md#meaningful-documentation

The comment states how the span maps to time and names the uses it serves: posting trot, pedalling and rowing.

## @evidence contracts/development/design.md#principled-representation

The span is stated in cycle shares on a named entity's named cycle, so it follows the cycle's own timing instead of a copied period.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It names the cycle and the shares only; the cycle itself is `IAutoMovieMotionCycle`, read through the entity reader.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.ICycleSpan.type

## @evidence contracts/development/common.md#meaningful-documentation

The comment marks it as the variant's tag.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.ICycleSpan.entity

## @evidence contracts/development/common.md#meaningful-documentation

The comment names it as the entity that publishes the cycle.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.ICycleSpan.cycle

## @evidence contracts/development/common.md#meaningful-documentation

The comment names it as the cycle's name on that entity.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.ICycleSpan.from

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the share and its range, [0, 1).

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.ICycleSpan.to

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the closing share and what a value above 1 means, with an example.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.ISequence

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what a sequence is for, with examples.

## @evidence contracts/development/design.md#principled-representation

The phase record is a type parameter so an entity's sequence carries its own phase fields while sharing the generic shape.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It holds only the ordered phases; timing variation belongs to an entity's instance.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.ISequence.phases

## @evidence contracts/development/common.md#meaningful-documentation

The comment states the order and that each name opens its phase.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.IPhase

## @evidence contracts/development/common.md#meaningful-documentation

The comment names it as one phase of a sequence.

## @evidence contracts/development/design.md#principled-representation

The length type is a parameter so an entity widens it without a second phase record.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It carries the name, the length and whether the name is an event.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.IPhase.name

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the name opens the phase, is unique, and is neither `start` nor `end`.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.IPhase.length

## @evidence contracts/development/common.md#meaningful-documentation

The comment names it as the phase's length; the length type documents its forms.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.IPhase.event

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the default, what false changes, and the case it serves: a first phase that would repeat `start` at 0.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.IInfluence

## @evidence contracts/development/common.md#meaningful-documentation

The comment names it as an influence window over two instants.

## @evidence contracts/development/design.md#principled-representation

The window is stated in instants, so it moves with the manner's timing; the ramps and peak are optional with stated defaults.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It is the props of `influence` and resolves to `IAutoMovieMotionInfluence`.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.IInfluence.from

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the weight leaves 0 at this instant.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.IInfluence.to

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the weight is back at 0 at this instant.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.IInfluence.rise

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit and the default, 0.1 of the window.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.IInfluence.fall

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit and the default, 0.1 of the window.

# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases.IInfluence.peak

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the range and the default, 1.

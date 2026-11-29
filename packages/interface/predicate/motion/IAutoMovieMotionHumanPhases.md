# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases

## @evidence contracts/development/common.md#meaningful-documentation

The comment describes the three ways a person's phases are laid out (one reach, named phases, added names), the phrase instants the reach maps to, and how aimed and transported lengths are timed and bounded under the manner.

## @evidence contracts/development/design.md#principled-representation

It extends the generic phases reader with the reach's instants as its default type argument, so a reach's readers type-check their instant names and a sequence's carry its own.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It adds no member to the generic reader; the human specifications live in its namespace, and the timing laws stay with `AutoMovieMotionHumanPhases`.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.uses

## @evidence contracts/development/common.md#meaningful-documentation

The comment states which readings are reported, who adds them to the plan, and the default.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.Instant

## @evidence contracts/development/common.md#meaningful-documentation

The comment defines each boundary of one reach.

## @evidence contracts/development/design.md#principled-representation

A closed union of five names gives a reach's readers compile-time instant checks.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It names only the reach's own boundaries; the phrase's names stay with the clock.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.Length

## @evidence contracts/development/common.md#meaningful-documentation

The comment names every form of a person's phase length.

## @evidence contracts/development/design.md#principled-representation

It widens the generic length by two tagged movement timings, so a law states a reach's distance and target instead of a guessed duration.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The two additions are the movement-time laws the arm planner already judges.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.IAimed

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what is timed and by what.

## @evidence contracts/development/design.md#principled-representation

Distance and target width are the inputs of Fitts's law.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It carries those two inputs and its tag.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.IAimed.type

## @evidence contracts/development/common.md#meaningful-documentation

The comment marks it as the variant's tag.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.IAimed.reach

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the distance's unit, metres.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.IAimed.target

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the width's unit, metres, what it is measured across, and 0 for a point.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.ITransport

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what kind of movement it times, with examples.

## @evidence contracts/development/design.md#principled-representation

A free-space movement's time depends on its distance alone, so the variant carries the distance only.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It carries the distance and its tag.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.ITransport.type

## @evidence contracts/development/common.md#meaningful-documentation

The comment marks it as the variant's tag.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.ITransport.reach

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the distance's unit, metres.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.IRanged

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the length is a declared range in seconds and how it is read.

## @evidence contracts/development/design.md#principled-representation

A tagged range lets a law declare a skill-dependent phase length without computing it.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It carries the range and its tag.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.IRanged.type

## @evidence contracts/development/common.md#meaningful-documentation

The comment marks it as the variant's tag.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.IRanged.range

## @evidence contracts/development/common.md#meaningful-documentation

The comment states the range's unit, seconds.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.ISpec

## @evidence contracts/development/common.md#meaningful-documentation

The comment names it as one reach to a contact and back.

## @evidence contracts/development/design.md#principled-representation

The four lengths map one to one onto the clock's phrase; the added names are typed by a parameter so a reader of an added name type-checks.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Only the approach is required; every other field has a stated default.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.ISpec.wait

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the wait is still, its unit and its default.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.ISpec.approach

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the span from the start to the contact.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.ISpec.hold

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit and the default.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.ISpec.release

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the span back from the contact and its default, the approach's length.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.ISpec.manner

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what the manner varies and the default.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.ISpec.names

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives an example, states that each name is an event and accepted wherever its instant is, and the default.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.ISequence

## @evidence contracts/development/common.md#meaningful-documentation

The comment names it as named phases at the performer's manner.

## @evidence contracts/development/design.md#principled-representation

It extends the generic sequence with the person's phase record, the manner and added names.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It adds the two fields the person's timing needs.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.ISequence.manner

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what the manner varies and the default.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.ISequence.names

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that each name is an event and accepted wherever its instant is, and the default.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.IProgress

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what the progress is over, a scalar other than time, with an example.

## @evidence contracts/development/design.md#principled-representation

A value and the two ends of its span, with a closed choice of profile, are the whole input of a pure function of the scalar.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It is the props of `AutoMovieMotionHumanPhases.progress` and nothing more.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.IProgress.value

## @evidence contracts/development/common.md#meaningful-documentation

The comment names it as the scalar's value now.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.IProgress.from

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that progress is 0 here and that the span may run either way.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.IProgress.to

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that progress is 1 here and that it differs from `from`.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.IProgress.shape

## @evidence contracts/development/common.md#meaningful-documentation

The comment names both profiles and the default.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.IPhase

## @evidence contracts/development/common.md#meaningful-documentation

The comment names it as one phase of a person's sequence.

## @evidence contracts/development/design.md#principled-representation

It extends the generic phase with the person's lengths and the two ways a phase escapes the manner's draw, `still` and `fixed`.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It adds those two flags.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.IPhase.still

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what a still phase is, that it keeps its length, and the default.

# src/motion/IAutoMovieMotionHumanPhases.ts#IAutoMovieMotionHumanPhases.IPhase.fixed

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that a fixed phase moves with its authored length, gives an example, the default, and that a cycle span is always fixed.

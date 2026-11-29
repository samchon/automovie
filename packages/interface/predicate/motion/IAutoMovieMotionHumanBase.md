# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase

## @evidence contracts/development/design.md#principled-representation

What carries a body is a closed union tagged by `kind`: a seated base carries the seat it was sat on, every other base only its kind. The performance passes a declared base on to the next action, so an act reads the base it was entered on rather than guessing it from the posture.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two variants: the seated one with its seat, and the plain one for every other kind.

# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase.Kind

## @evidence contracts/development/design.md#principled-representation

The base kinds as one closed literal list, so the plain variant and every reader enumerate the same kinds.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Nine kinds, each a base an action can end on.

# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase.ISeated

## @evidence contracts/development/design.md#principled-representation

A seated base keeps the seat the sitting action declared, so the action that leaves it reads the seat's height, heading and free side; it is absent when the body was seated by an action that declared none.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag and one optional seat.

# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase.ISeat

## @evidence contracts/development/design.md#principled-representation

The seat a base keeps is the sitting actions' own seat record narrowed to the fields the leaving action reads, so the two records cannot drift apart.

## @evidence contracts/development/design.md#minimal-and-owned-surface

A `Pick` of ten fields of the sitting actions' seat.

# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase.IPlain

## @evidence contracts/development/design.md#principled-representation

Every base but the seated one carries nothing beyond its kind.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag.

# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase.IAfterProps

## @evidence contracts/development/design.md#principled-representation

The base a body leaves an action on follows from the action's declared base, the base it was entered on, the supports open at the instant and the share of the action reached; the declared base wins once the action completes.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Four fields, each an input of that rule.

# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase.IProps

## @evidence contracts/development/design.md#principled-representation

The holding base commands read everything but the act's phases from the entry, so the phases are their only input; the base lasts the phases' duration.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One field.

# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase.IRide

## @evidence contracts/development/design.md#principled-representation

A ride is the moving site, how the body rests on it and three responses to its motion: the share of the balance angle leaned against its acceleration, the share of its own pitch and roll leaned back against, and the stride average. Two foot sites carry a body standing across two carriers.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The phases, the site and the posture, plus four optional refinements with stated defaults.

# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase.IFeet

## @evidence contracts/development/design.md#principled-representation

Two moving foot sites, one per foot, so a body carried at their midpoint frame stands across two horses or two plates.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two sites.

# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase.ISettle

## @evidence contracts/development/design.md#principled-representation

A settle is the posture to reach, the frame it is expressed in, the via points and the window, after minimum-jerk via-point paths and a displacement onto a moving target; the body before the settle is an optional live reader, so a body riding its bearer is set down from where it is.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The phases, the posture, the frame and two instants, plus two optional refinements (the via points, the body before).

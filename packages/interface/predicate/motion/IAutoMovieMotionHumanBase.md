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

# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase.IHang

## @evidence contracts/development/design.md#principled-representation

A hang is the act's phases, the stances in order and whether the holds belong to one rigid frame. The holds of a climb change from stance to stance, so the stances, each reached at a named instant of the phases, are the input; a flat list of holds could not say when each is taken. A braced frame keeps the body's roll, which a ladder needs and a rope does not.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The phases and the stances, plus one optional flag with a stated default.

# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase.IHangStance

## @evidence contracts/development/design.md#principled-representation

A stance is the instant it is reached and the holds the body bears on then, after the stance sequences of multi-contact planning (Escande, Kheddar and Miossec 2013). The limbs it lets go free, the posture its solve stays nearest and its heading are the three ways a stance shapes the body beyond its holds: a tucked hang, a body turned to lie along a rope.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The instant and the holds, plus three optional refinements, each absent by default.

# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase.IHold

## @evidence contracts/development/design.md#principled-representation

A hold is a body point bearing on a place, how it touches (closed on a handle, or pressed by the body's weight) and whether it is set down anew on the same place. The touch defaults from the body point, a hand gripping and a foot or knee bearing, so a stance names only what differs.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The body point and the place, plus two optional refinements with stated defaults.

# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase.HoldTarget

## @evidence contracts/development/design.md#principled-representation

A hold bears on a site of the entity that owns it, on a frame offset from such a site, or on the floor under a point. The offset lets two hands share one rung a shoulder's width apart and turns the contact's outward normal; the floor carries a foot that has not left it yet. All three are frame targets, so the frame owner reads them at every second.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Three variants of the shared frame target, no new type.

# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase.IHoldEffector

## @evidence contracts/development/design.md#principled-representation

The body points a hang bears on are the hands, the feet and the knees, the parts the support law places on a hold; each is the shared effector variant, so a hold names a body point the way every other goal does.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Three variants of the shared effector union.

# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase.IRoute

## @evidence contracts/development/design.md#principled-representation

A route is where the body arrives, the frames it passes, its pace, where its chest faces and the performer's manner, the inputs a gait law steps from. The arrival is a frame target, so its heading is the facing on arrival and a moving or named place is read like any other target; the pace picks walking or running from the gait laws' own pace names; the manner is passed as the phases take it, so a law that slows the walk (a carried load) states it there.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The arrival frame, plus four optional refinements with stated defaults (no via points, `normal`, along the path, the gait's own manner).

# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase.ITravel

## @evidence contracts/development/design.md#principled-representation

A travel is a route laid on the act's clock between two instants. The gait decides how long the steps take, so the window is the phases' and the route's measure sizes it; the body stands still before the first step and rests on the arrival after the last.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The route's fields, plus the phases and two instants.

# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase.IRouted

## @evidence contracts/development/design.md#principled-representation

A route's measure is the seconds it takes, its heel strikes and the second of the last one: what a law needs to size the travel's phase and to time a part to the closing step.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Three numbers, each read from the gait law's own plan.
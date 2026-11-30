# src/motion/IAutoMovieMotionHumanGrip.ts#IAutoMovieMotionHumanGrip.IOn

## @evidence contracts/development/design.md#principled-representation

A grip is one hand, one site and the instants of its life: leaving the entry, closing, the stages after the closure, the release and the return. The site is any entity's (`IAutoMovieMotionFrameTarget.ISite`), so a prop's affordance, a partner's palm and the performer's own wrist share one form and one claim on the occupancy ledger. Custody is a consequence of the site and the release, not a second switch: a prop gripped with no release is taken, a grip with a release or on a body never is, and `take` only states the exceptions (a supporting second hand that does not take, a pass between hands that does). A take that also lets go is refused, because a held prop leaves the hand only through `AutoMovieMotionHumanCustody`.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The arm's stages reuse `IAutoMovieMotionHumanReach.Stage`, so moving the just-gripped prop is a goal stage whose effector is that prop, not a field of the grip. `along` and `freedom` are optional refinements of the affordance's own grasp; `back` exists only with a release. `use` asks for a grasp chosen for a later use.

# src/motion/IAutoMovieMotionHumanGrip.ts#IAutoMovieMotionHumanGrip.Mechanism

## @evidence contracts/development/design.md#principled-representation

A closed union of the four rigid motions a hand drives a one-degree-of-freedom part through: a press and a slide translate along one axis of the target, a turn and a swing rotate about one line. Each names only the amount its motion needs, in its own unit, so the drive is a closed form of the travel and never a simulation.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The press's travel is optional because a button's articulation declares its own; the swing's hinge is optional because a door's handle rides a declared hinge. Every other amount is required.

# src/motion/IAutoMovieMotionHumanGrip.ts#IAutoMovieMotionHumanGrip.IDrive

## @evidence contracts/development/design.md#principled-representation

A drive is the hand surface, the target, the mechanism and the instants: on the target at `at`, moved until `until`, back by `to`. The hand's goal is its goal on the target carried by the mechanism's rigid motion at each second's travel, so the hand cannot drift off the moving part. A profile, when given, is the travel over film seconds in the mechanism's unit, so a closer's damped swing or a pendulum's release drives the hand by the same closed form the part follows.

## @evidence contracts/development/design.md#minimal-and-owned-surface

No recruitment ladder: a drive's hand stays on a part the body has been placed at, and a law that must lean or step toward it composes that part itself.

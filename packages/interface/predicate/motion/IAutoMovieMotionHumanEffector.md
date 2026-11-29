# src/motion/IAutoMovieMotionHumanEffector.ts#IAutoMovieMotionHumanEffector

## @evidence contracts/development/design.md#principled-representation

A closed union of the person's contact points, tagged by `type`, each variant carrying only what picks the point (a side, a surface, a share along a forearm, a prop's site). Each effector has one frame, origin at the contact and +Y the touching surface's outward normal, so a goal's alignment reads every variant alike. Held and worn props' points are variants too, so a tool's tip or a glove's pocket is placed by the same goal as a palm.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Ten variants, the points the owners place today; another point is an additive variant.

# src/motion/IAutoMovieMotionHumanEffector.ts#IAutoMovieMotionHumanEffector.IHand

## @evidence contracts/development/design.md#principled-representation

A side picks the hand and an optional surface picks the point on it, the palm centre by default.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag, one side and one optional surface.

# src/motion/IAutoMovieMotionHumanEffector.ts#IAutoMovieMotionHumanEffector.IFoot

## @evidence contracts/development/design.md#principled-representation

A side picks the foot and an optional bearing point (ball, heel, sole, toe) picks where it bears, the sole by default.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag, one side and one optional point.

# src/motion/IAutoMovieMotionHumanEffector.ts#IAutoMovieMotionHumanEffector.IHead

## @evidence contracts/development/design.md#principled-representation

The head is single, so only the point on it is chosen, the forehead by default.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag and one optional point.

# src/motion/IAutoMovieMotionHumanEffector.ts#IAutoMovieMotionHumanEffector.IPelvis

## @evidence contracts/development/design.md#principled-representation

The pelvis bears at the seat bones or at one hip, chosen by an optional point, the seat bones by default.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag and one optional point.

# src/motion/IAutoMovieMotionHumanEffector.ts#IAutoMovieMotionHumanEffector.IKnee

## @evidence contracts/development/design.md#principled-representation

A knee's front is fixed by its side.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag and one side.

# src/motion/IAutoMovieMotionHumanEffector.ts#IAutoMovieMotionHumanEffector.IElbow

## @evidence contracts/development/design.md#principled-representation

An elbow's point is fixed by its side.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag and one side.

# src/motion/IAutoMovieMotionHumanEffector.ts#IAutoMovieMotionHumanEffector.IForearm

## @evidence contracts/development/design.md#principled-representation

A forearm's ulnar edge is a line, so a side and a share from the elbow to the wrist pick the point, the middle by default.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag, one side and one optional share.

# src/motion/IAutoMovieMotionHumanEffector.ts#IAutoMovieMotionHumanEffector.IBack

## @evidence contracts/development/design.md#principled-representation

The back between the shoulder blades is one point, so the variant is its tag alone.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag.

# src/motion/IAutoMovieMotionHumanEffector.ts#IAutoMovieMotionHumanEffector.IHeld

## @evidence contracts/development/design.md#principled-representation

A held prop's point is named by the prop and one of its sites, so the placing command moves the holding hand by the inverse of its hold and the prop's point lands on the goal. An optional axis aligns a tool's shaft with the target's +Z and leaves the turn about it to the goal's freedom.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag, one prop and two optional refinements.

# src/motion/IAutoMovieMotionHumanEffector.ts#IAutoMovieMotionHumanEffector.IAxis

## @evidence contracts/development/design.md#principled-representation

A line through a held prop is fixed by two of its sites, read through the prop's own frames, so it follows the prop however it is held.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two site names.

# src/motion/IAutoMovieMotionHumanEffector.ts#IAutoMovieMotionHumanEffector.IWorn

## @evidence contracts/development/design.md#principled-representation

A worn prop's point is named by the prop and one of its sites; it moves with the wearing segment by the wear offset, so the placing command moves that segment, as a held point moves the holding hand.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag, one prop and one optional site.

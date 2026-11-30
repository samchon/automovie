# src/motion/IAutoMovieMotionHumanIntercept.ts#IAutoMovieMotionHumanIntercept.ISolve

## @evidence contracts/development/common.md#meaningful-documentation

Each field states its unit and frame: action-local seconds for the window and the pinned second, the throwing action's anchor whose launch record is met (not a performer), both hands when the sides are absent, and the refusal a pinned second beyond reach gives.

## @evidence contracts/development/design.md#principled-representation

A meeting is asked for by the moving prop, the throwing action's anchor, the hands allowed, a window in action-local seconds and, optionally, a pinned second. The flight is read from the anchored action's launch record, never copied in, so a catch follows the actual throw, and a pinned second either meets the ball there or is refused.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The prop, the anchor, the optional hands, the two window seconds and the optional pinned second. Reach and timing come from the body, the reach owner and the defaults, so the caller states nothing the solver can derive.

# src/motion/IAutoMovieMotionHumanIntercept.ts#IAutoMovieMotionHumanIntercept.IIntercept

## @evidence contracts/development/common.md#meaningful-documentation

Each field states its unit and frame, the travel and width say which aimed-approach input they serve, and the two reports say which reads they hold and who reports them.

## @evidence contracts/development/design.md#principled-representation

A solved meeting is the second, the world point, the hand and the prop's velocity there, plus the hand's travel and the prop's width. The last two are exactly what an aimed approach (`IAutoMovieMotionHumanPhases.IAimed`) needs, so the law lays its phases from the meeting without measuring again. The solve is a query, not a part, so the defaults and skill ranges it read ride on the meeting to the give, whose part reports them in the plan.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Eight fields, each read by a consumer: the phases (second, travel, width), the grip (point, hand), the give (velocity) and the plan's reports (defaults, variations).

# src/motion/IAutoMovieMotionHumanIntercept.ts#IAutoMovieMotionHumanIntercept.IGive

## @evidence contracts/development/common.md#meaningful-documentation

The phases, the hands, the meeting and the instant the give ends, the action's end when absent.

## @evidence contracts/development/design.md#principled-representation

A give is the act's phases, the hands that give, the meeting they follow and the instant it ends. The motion itself is the closed-form damped response to the meeting's velocity, so nothing about its shape is authored.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The phases, the hands, the meeting and one optional instant; the frequency, damping and depth are defaults keys.

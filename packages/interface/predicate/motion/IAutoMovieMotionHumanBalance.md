# src/motion/IAutoMovieMotionHumanBalance.ts#IAutoMovieMotionHumanBalance.ICentred

## @evidence contracts/development/common.md#meaningful-documentation

Each field states its unit and frame: the centre of mass and the extrapolated centre in world metres, and the linear inverted pendulum's eigenfrequency in radians per second with the length it is computed from.

## @evidence contracts/development/design.md#principled-representation

The extrapolated centre `x + v / omega` is what balance is judged by (Hof, Gazendam and Sinke 2005). The pendulum's length is the centre's height above the bearing soles (Kajita et al. 2001), so a crouch, a step and a slope read their own omega.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Three fields; the velocity is an input, not echoed.

# src/motion/IAutoMovieMotionHumanBalance.ts#IAutoMovieMotionHumanBalance.IMeasure

## @evidence contracts/development/common.md#meaningful-documentation

The posture in world metres and the centre's velocity in world metres per second, at rest when absent.

## @evidence contracts/development/design.md#principled-representation

One posture and one velocity are everything the margin of stability depends on.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two fields, the velocity optional with a stated default.

# src/motion/IAutoMovieMotionHumanBalance.ts#IAutoMovieMotionHumanBalance.IMeasured

## @evidence contracts/development/common.md#meaningful-documentation

Each field states its unit, frame and sign: the centre fields as `ICentred`, the support hull in world metres, the margin in metres positive inside, and the offset in metres positive ahead along the heading.

## @evidence contracts/development/design.md#principled-representation

The reading composes the support and the centre on one solve of the posture, so the margin and the offset are computed against the same hull the reading returns.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It extends `ICentred` with the three values a stance test reads; nothing a caller cannot use.

# src/motion/IAutoMovieMotionHumanBalance.ts#IAutoMovieMotionHumanBalance.IKeep

## @evidence contracts/development/common.md#meaningful-documentation

Each field states its meaning: the act's phases, the part shifted (the hips when absent) and the two instants, and that a declared window is never given with them.

## @evidence contracts/development/design.md#principled-representation

A keep over two instants is a balance-stage modifier window; its bounds are instants of the act's phases, not shares, so it survives a change of duration.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The window and the part; the part has a stated default.

# src/motion/IAutoMovieMotionHumanBalance.ts#IAutoMovieMotionHumanBalance.IKeepWindow

## @evidence contracts/development/common.md#meaningful-documentation

The law's declared physical window in action seconds, and that nothing is kept when it is null.

## @evidence contracts/development/design.md#principled-representation

A law that declares a physical balance window passes it on whole: its part, weight and ramps are the law's declaration, so `keep` applies them as declared rather than re-deriving them from instants.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One field, the existing `Window`; the never-present `phases` keeps the two keep forms apart.

# src/motion/IAutoMovieMotionHumanBalance.ts#IAutoMovieMotionHumanBalance.ILeanInto

## @evidence contracts/development/design.md#principled-representation

A lean into a force is the force, the window and what leans. The same moment balance about the ankles is met by carrying the whole body over the floor (a push, a pull, a ladder steadied) or by tipping the head, arms and trunk about the hips (a bag held at the side leans the trunk away, Zhang, Ye and Wang 2010), so the strategy is one closed choice on the same force rather than a second command.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The phases, the force and two instants, plus one optional choice with a stated default (`root`).

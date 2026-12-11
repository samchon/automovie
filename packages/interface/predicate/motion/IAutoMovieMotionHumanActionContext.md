# src/motion/IAutoMovieMotionHumanActionContext.ts#IAutoMovieMotionHumanActionContext.ITravelPeer

## @evidence contracts/development/common.md#meaningful-documentation

A travel peer carries its subject, body and displayed root reader on the film clock. When the source exposes its placed events and curve boundaries, `knots` gives those film seconds to seed a clearance inspection.

## @evidence contracts/development/design.md#principled-representation

The peer retains the actual root motion and the times of its boundaries. A peer without an exposed knot schedule still has a root read at any requested film second.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The clearance owner uses the knot list to segment its search without acquiring the peer's private motion tracks or preparing its display again.

# src/motion/IAutoMovieMotionHumanActionContext.ts#IAutoMovieMotionHumanActionContext.notice

## @evidence contracts/development/common.md#meaningful-documentation

An action that provides playable motion can attach a finding with film second and world point. The default is a warning. An error leaves the supplied motion playable and makes the performance result unsuccessful.

## @evidence contracts/development/design.md#principled-representation

The placement stage attaches findings to the retained action and keeps independent errors even when they concern the same named axis.

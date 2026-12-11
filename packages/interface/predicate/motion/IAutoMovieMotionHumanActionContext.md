# src/motion/IAutoMovieMotionHumanActionContext.ts#IAutoMovieMotionHumanActionContext.ITravelPeer

## @evidence contracts/development/common.md#meaningful-documentation

A travel peer carries its subject, body and displayed root reader on the film clock. When the source exposes its placed events and curve boundaries, `knots` gives those film seconds to seed a clearance inspection.

## @evidence contracts/development/design.md#principled-representation

The peer retains the actual root motion and the times of its boundaries. A peer without an exposed knot schedule still has a root read at any requested film second.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The clearance owner uses the knot list to segment its search without acquiring the peer's private motion tracks or preparing its display again.

# src/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.IMonkeyTraverse

## @evidence contracts/development/common.md#meaningful-documentation

The route names the fixed prop and its level bar. Travel is in metres along the bar's signed axis. It starts from the projected entry root when mounting and the leading grip when `entry` is `hanging`. Manner controls the move beats.

## @evidence contracts/development/design.md#principled-representation

The caller selects hanging continuation explicitly. Rope preparation checks the bar and entry during placement. A mount requires free hands and planted feet. A continuation requires a completed hanging action whose four terminal contacts still bear on the same bar in the displayed pose. The planner bounds the final station and admits the resulting support keys.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The parameters reuse the shared rope route's subject, affordance, travel and manner. The entry option selects which staged base to use. The planner derives the exact stations and phase times.

# src/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.monkeyTraverse

## @evidence contracts/development/common.md#meaningful-documentation

The action documents the standing and hanging entries, the stationary level bar, the travel datum each entry uses, the contact sequence and the hanging successor state.

## @evidence contracts/development/implementation.md#principled-implementation

The template selects the hooked style of `AutoMovieMotionHumanBase.prepareRopeTraverse` and composes its returned clock and base. The command admits the fixed guide and displayed entry, places alternating hand transfers and foot hooks, and returns the terminal hanging supports. The template publishes the command's events and windows through the shared authoring operation.

## @evidence contracts/development/implementation.md#efficient-algorithms

The template prepares one support course through the public base command. Composing that base reuses the command's contact keys, windows and tracks.

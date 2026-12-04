# src/motion/IAutoMovieMotionHumanGuard.ts#IAutoMovieMotionHumanGuard.IHold

## @evidence contracts/development/common.md#meaningful-documentation

The phase clock names the opening and end of the guard window and, optionally, when the gloves arrive at guard. The lead, sport, and held sides determine the glove targets. The omitted arrival instant takes the guard at the opening.

## @evidence contracts/development/design.md#principled-representation

The operation reads the three instants on one phase clock. `AutoMovieMotionHumanGuard.hold` admits the arrival within the opening and end and refuses an inverted window or an empty list of arms before fitting.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The guard template gives its stance set instant as the glove arrival. Strikes and shuffles use the same command without an arrival to carry an already held guard. The phase type owns the instant names and the human side and guard style unions own the remaining choices.

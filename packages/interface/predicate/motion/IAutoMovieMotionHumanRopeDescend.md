# src/motion/IAutoMovieMotionHumanRopeDescend.ts#IAutoMovieMotionHumanRopeDescend

## @evidence contracts/development/common.md#meaningful-documentation

The written style distinguishes the final rappel transfer and the bounded slide from the alternating descent. The final transfer starts on a fixed upright rope with one active braking grip and both feet locked. It lands one foot at a time on level ground before releasing the retained grip. The rate in metres per second sets each transfer's duration from the foot drop, bounded below by the rope beat. The slide travels the authored distance in metres and treats the rate as its peak. It retains the posed hand and foot bearing as their material stations change and stops above the floor.

## @evidence contracts/development/design.md#principled-representation

The `descend` discriminant names the downward action. The rope and line name a prop and its bar. The rappel checks a near-floor hanging entry, one braking grip and finite transfer times. The explicit slide requires positive finite travel and rate, an already hanging paired pose, a stationary bar and enough span and floor clearance to stop on it. The dispatch selects these checks before preparing the action.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The same props enter the rope action through the existing chain template. The displayed grip and feet supply the starting stations. The slide passes its two root keys to the existing pose command and preserves the displayed joints. The stepping descent continues to use the common phase clock and support planner.

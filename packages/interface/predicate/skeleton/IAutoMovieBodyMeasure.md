# src/skeleton/IAutoMovieBodyMeasure.ts#IAutoMovieBodyMeasure.handBreadth

## @evidence contracts/development/common.md#meaningful-documentation

The field is the hand's breadth across the metacarpal heads in metres, the mean of both hands. It names its two sources: a Human body's identity measure, and for a rig without one the hand colliders across the knuckle line. It states that the fallback errs wide by about 5 % and why.

## @evidence contracts/development/design.md#principled-representation

A skin breadth cannot be derived from joint centres, which sit inside the hand, so the measure carries the identity's own value instead of a ratio of a rig length. Frame's body-relative hand places and Grip's width checks read one field rather than each scaling a length of their own.

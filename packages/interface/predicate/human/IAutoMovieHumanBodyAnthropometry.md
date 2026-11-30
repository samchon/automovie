# src/human/IAutoMovieHumanBodyAnthropometry.ts#IAutoMovieHumanBodyAnthropometry

## @evidence contracts/development/common.md#meaningful-documentation

The record names the measures a Human's generator resolved that its rig cannot give, in metres, read from the person's identity rather than the joint centres. It names its producer, `AutoMovieHumanCanonicalBody.prepare`, and its consumer, `AutoMovieMotionHumanBody.create`.

## @evidence contracts/development/design.md#principled-representation

The identity measures travel beside the rig instead of inside it, so the engine's body measure stays a pure function of the rig and a body without an identity still measures.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It holds only the hand breadth that owners read today and grows by additive fields, each with a reader.

# src/human/IAutoMovieHumanBodyAnthropometry.ts#IAutoMovieHumanBodyAnthropometry.handBreadth

## @evidence contracts/development/common.md#meaningful-documentation

The breadth across the metacarpal heads in metres, the mean of both hands: each hand's given `handBreadth`, or the breadth its body predicts from stature and hand circumference when the hand is not measured.

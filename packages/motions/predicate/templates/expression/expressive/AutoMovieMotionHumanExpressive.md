# src/templates/expression/expressive/AutoMovieMotionHumanExpressive.ts#AutoMovieMotionHumanExpressive.fingerspell

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Hand.sequence` with a key for each letter, over a base that requires a free hand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The digits and the seconds of each letter, the approach and the return are parameters. The last letter is held for its own seconds.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The tests beside the file ask for the letters in order, a last shape that holds, and refusals of coincident keys and of an occupied hand. A case has to ask for a wrist that keeps still while the digits change.

# src/templates/expression/expressive/AutoMovieMotionHumanExpressive.ts#AutoMovieMotionHumanExpressive.mimeWall

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.openPalmReturn` to a frame in the world, over a base that requires a free hand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hand, the frame and the three lengths are parameters. No support is taken at the wall.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `expressive-mime-wall-left` and `-right` ask for the palm at the point of the wall at both ends of the hold, and for a wrist that travels there and back. That the palm does not drift inside the hold is not asked.

# src/templates/expression/expressive/AutoMovieMotionHumanExpressive.ts#AutoMovieMotionHumanExpressive.coinVanishReveal

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Hand.sequence` that opens the empty hand and holds it open. The base requires the coin in the other hand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The digits of the open hand, the coin and the three lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The test beside the file asks for a grip on the coin that lasts and for refusals of a missing or misplaced coin. A case has to ask that the coin does not show between the fingers.

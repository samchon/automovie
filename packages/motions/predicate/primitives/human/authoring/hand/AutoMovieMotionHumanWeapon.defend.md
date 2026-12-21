# src/primitives/human/authoring/hand/AutoMovieMotionHumanWeapon.ts#AutoMovieMotionHumanWeapon.defend

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The reaction and set window reference the same incoming action. Contact holds for its own authored length before recovery, independently of the defence movement.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanWeapon.defend binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanWeapon.test.ts` ("defend reads the partner's placed blow, is set before its contact and holds from that contact until it releases, for any body and movement") plays defensive blocks against placed blows on both `m-average` and `f-small` pairs, checking instant order, contact before impact, and forearm-to-fist contact across the hold. The test passes on HEAD.

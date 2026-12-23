# src/models/music/AutoMovieArchetypeDeskBoomMic.ts#AutoMovieArchetypeDeskBoomMic.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A clamp, a post and two arm lengths are declared with a chain of joints from the base's yaw to the head's tilt and a pop filter that draws off. The author states each joint's travel, and the compiler moves the chain.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Shoulder, elbow and head are sums of the author's rises and reaches, and the springs lie at fixed shares of each length. The springs are drawn only; the arm's balance is not claimed. Three constraints compare sums of sizes: the arm's end stays above the shoulder, the post stands on the jaw and the hand's grip ends below the springs. The last two stand in for what a declaration cannot yet state, that one part rests on another or stays clear of it, and nothing keeps the folded arms apart. These sums belong to this model alone and leave when the compiler refuses the same sizes for any model.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The boom cases turn, lower, fold and tip the arm and check that the lower arm leans by the asked angle and the tipped microphone clears it. They refuse a post wider than its jaw and a grip that reaches the springs, and the unit test refuses an arm whose end hangs below its shoulder. Every arm that `deskBoomMicCases.ts` accepts is the reference arm, so a model that ignored its sizes would pass; an arm of other sizes closes the gap.

- satisfied: false

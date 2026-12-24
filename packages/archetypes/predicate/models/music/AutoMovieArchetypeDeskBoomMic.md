# src/models/music/AutoMovieArchetypeDeskBoomMic.ts#AutoMovieArchetypeDeskBoomMic.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A clamp, a post and two arm lengths are declared with a chain of joints from the base's yaw to the head's tilt and a pop filter that draws off. The author states each joint's travel, and the compiler moves the chain.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Shoulder, elbow and head are sums of the author's rises and reaches, and post, springs, shock ring and the filter's bar are inputs of the build with authored defaults. The springs are drawn without mass or contact, and the arm's balance is not claimed, because no joint has a spring; `createDeskBoomMicArchetype.ts` marks the place. Three constraints there keep the arm's end above the shoulder, the post on the jaw and the hand's grip below the springs by sums that are particular to this model. They leave when a general check reports the same sizes. Nothing keeps the folded arms apart.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The boom cases turn, lower, fold and tip the arm and check that the lower arm leans by the asked angle and the tipped microphone clears it. They report a post wider than its jaw and a grip that reaches the springs, and the unit test reports an arm whose end hangs below its shoulder. A longer arm of another build in `deskBoomMicCases.ts` has not run yet.

- satisfied: false

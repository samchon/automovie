# src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.takeAKnee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One operation and its clock from `Base.prepareKneelTransition`, without the way back up.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The kind, the knee, the posture, the lengths and the balance are parameters. An omitted balance is left to the operation.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `standing-take-a-knee-right` and `standing-take-a-knee-left` ask for the step before the knee, for the shank on the floor beside a foot that never moved, for the trunk over it and for the stated hold. No case takes both knees by this name, or judges a stated posture or balance.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.kneelBriefly

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The operation of `takeAKnee` with its way back up.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The kind, the knee, the posture, the lengths and the balance are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `transition-kneel-briefly` asks for the knee, the settling and the stand in order and for a standing end. The knee on the floor is not asked there.

# src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.kneelSit

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The operation of `takeAKnee` with the kind that sits back on the heels.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The knee, the posture, the lengths and the balance are parameters. The kind is what the name says.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `standing-kneel-sit` asks for one knee and then the other on the floor and for the hips behind and down on the heels from `seatOnHeels`. No case judges a stated posture, free hands or a balance by this name.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.squatSit

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `Everyday.crouch` to a knee angle with the heels up.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The degrees, the pitch, the lengths, the balance and the manner are parameters. The raised heels are what the name promises.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `transition-squat-sit` asks for the way down, the low and the way up in order and for a standing end. The angle of the knees and the raised heels are not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.braceForImpact

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `Everyday.brace` of the kind `impact`, with a return to standing allowed at any time.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

What is anticipated and both lengths are parameters. The kind is what the name says.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `standing-brace-impact` asks for `set` after the stated seconds, for the feet apart along the blow and across it, for lower hips, for the mass between the feet and for both palms before the breast until the end.

- satisfied: true

# src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.stepOver

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Step.over`, and its own measure for each of the five intervals.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The obstacle, the lead, the five intervals and the manner are parameters. The next action may start only from the second landing, which is stated in the policy.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `standing-step-over-right` and `standing-step-over-left` ask for the four instants in order, for heel, ball and toe of each foot above the kerb on the way over and beyond it at the landing, for one foot that bears meanwhile and for both beside each other at the end. The tests beside the file refuse a walk or a stand before the second landing. No case lands on another level, and none states a manner.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.takeAKnee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One operation and its clock from `Base.prepareKneelTransition`, without the way back up.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The kind, the knee, the posture, the lengths and the balance are parameters. An omitted balance is left to the operation.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays this name. A capture case of `everydayActionCases.ts` shows it once its input is supplied, and the test beside the file asks for its support, hold and exit. The `kneel-*` cases measure the same operation.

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

No feature case plays this name. Capture cases of `everydayActionCases.ts` and `householdWorkCases.ts` show it once their input is supplied. The case `kneel-sitBack` asks for the bent knee of the same operation.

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

No feature case plays it. A capture case shows it once its input is supplied, and the tests beside the file ask for a fixed front ankle, for a rear foot set back in leg lengths and for the return during both phases.

# src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.stepOver

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Step.over`, and its own measure for each of the five intervals.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The obstacle, the lead, the five intervals and the manner are parameters. The next action may start only from the second landing, which is stated in the policy.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The tests beside the file ask for each lead over a fixed kerb while the other foot bears, and for a walk or a stand refused before the second landing and admitted at it. A case has to ask for the clearance of both feet over the obstacle.

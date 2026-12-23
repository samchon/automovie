# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanCarriage.ts#AutoMovieMotionHumanCarriage.over

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The function hands its length and its carriage to `carriedAttitude`, which returns a clock and operations: arm goals for the resting hands, digit keys, added angles, a lean, a face, a look and repeated swings. The one outcome is a bearing that is there from `carried` to `carriedEnd` over a length another movement decides. Where a hand comes to lie and how the arm gets there is solved by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Every stated second is cut out of the whole by a nested `split` length, so the compiler subtracts them and refuses a whole that is too short. The helper sorts the hands of a moment into those the carriage already keeps and those that hang free, and names the instants. It adds no angle, place or duration of its own. The digits a hand may take are joint angles of one hand, from `handDigits`; the `@todo` there waits for digits that close until they touch what is named. The carriage and its moments are sorted here into one clock; the `@todo` in `carriedAttitude` waits for consecutive attitudes that the compiler blends.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The suite `AutoMovieMotionHumanCarriage.test.ts` plays a carriage of four seconds twice on a medium and a small body. It asks for the order of the instants, the whole length, both palms on the hips throughout, the stated bend at both ends of the carriage, one nod that comes and goes and a body back as it began. A hand sent six forearms ahead must be refused on that arm. `carriedAttitude.test.ts` checks the seconds of the clock, a kept and a free hand in a moment and the two tiers of the face. The `walking-style-*` cases ask for digits, swings and moments over walks.

- satisfied: true

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanCarriage.ts#AutoMovieMotionHumanCarriage.prepareWalk

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One travel operation from `AutoMovieMotionHumanStep.prepareWalk` and one carriage come back on a shared clock. The outcome is a walk and the bearing it is walked in as one character. The compiler plans the steps, finds how long they take and gives that length to the carriage.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The length of the carriage is stated as the `operation` length of the travel, which no authoring code evaluates. The route and the gait pass through with the author's own numbers, and the carriage passes to the same helper that `over` uses. The digits a hand may take are joint angles of one hand, from `handDigits`; the `@todo` there waits for digits that close until they touch what is named. The sorting of moments in `carriedAttitude` waits in the same way.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The suite `AutoMovieMotionHumanCarriage.test.ts` walks three metres in a bent bearing on two bodies, twice each. It asks for the carriage reached before it is left, at least half of the stated bend at both of those instants, the hips over the stated point at the end and a standing end. The refusal of a hand past the arm is asked of `over`, whose helper declares the hands of both functions. On the average body the case stays red: the planted foot of the engine's walk turns at 0.08 m/s where 0.05 is allowed.

- satisfied: false

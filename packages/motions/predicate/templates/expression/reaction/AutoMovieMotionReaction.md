# src/templates/expression/reaction/AutoMovieMotionReaction.ts#AutoMovieMotionReaction.give

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`give` returns one act that gives way over both feet and stands again.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`notices`, `share`, `chestAngle`, and `side` are required authored inputs of `IGive` (`AutoMovieMotionReaction.ts:62-97`); no default notice delay, share, chest spread, or hand-sign side remain.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls `give`; only the staged cases use it. Required: play it through the SDK. The suite was not run in this review.

- satisfied: false

# src/templates/expression/reaction/AutoMovieMotionReaction.ts#AutoMovieMotionReaction.stagger

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`stagger` returns one act that tips, steps after the weight and stands.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`notices`, `steps`, `tips`, `swings`, `settles`, `tipShare`, and `lift` are required authored inputs of `IStagger` (`AutoMovieMotionReaction.ts:141-190`); no default step list, durations, tip share, or foot lift remain.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls `stagger`. Required: play it through the SDK. The suite was not run in this review.

- satisfied: false

# src/templates/expression/reaction/AutoMovieMotionReaction.ts#AutoMovieMotionReaction.fall

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`fall` returns one act that falls to the back or the front and stays.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`notices` and every beat duration, lean, joint bend, and knee/palm placement are required authored inputs of `IBackFall` / `IFrontFall` (`AutoMovieMotionReaction.ts:196-254`); no hardcoded fall timings, leans, bends, or contact places remain.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls `fall`. Required: play both ways through the SDK. The suite was not run in this review.

- satisfied: false

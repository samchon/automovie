# src/templates/expression/reaction/AutoMovieMotionReaction.ts#AutoMovieMotionReaction.give

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`give` returns one act that gives way over both feet and stands again.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`notices`, `share`, `chestAngle`, and `side` are required authored inputs of `IGive` (`AutoMovieMotionReaction.ts:62-97`); no default notice delay, share, chest spread, or hand-sign side remain.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionReaction.test.ts` plays `give` through the SDK and asserts the beat moments, hip displacement along `way`, and upright recovery. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/templates/expression/reaction/AutoMovieMotionReaction.ts#AutoMovieMotionReaction.stagger

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`stagger` returns one act that tips, steps after the weight and stands.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`notices`, `steps`, `tips`, `swings`, `settles`, `tipShare`, and `lift` are required authored inputs of `IStagger` (`AutoMovieMotionReaction.ts:141-190`); no default step list, durations, tip share, or foot lift remain.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionReaction.test.ts` plays `stagger` through the SDK and asserts beat order (`still -> tipped -> lifts -> caught -> stands`) and displaced foot placement. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/templates/expression/reaction/AutoMovieMotionReaction.ts#AutoMovieMotionReaction.fall

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`fall` returns one act that falls to the back or the front and stays.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`notices` and every beat duration, lean, joint bend, and knee/palm placement are required authored inputs of `IBackFall` / `IFrontFall` (`AutoMovieMotionReaction.ts:196-254`); no hardcoded fall timings, leans, bends, or contact places remain.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionReaction.test.ts` plays both `onto: "back"` and `onto: "front"` falls through the SDK and asserts beat moments and grounded body heights. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

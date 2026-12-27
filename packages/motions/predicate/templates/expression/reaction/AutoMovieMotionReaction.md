# src/templates/expression/reaction/AutoMovieMotionReaction.ts#AutoMovieMotionReaction.give

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`give` returns one act that gives way over both feet and stands again.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`notices`, `share`, `chestAngle`, and `side` are required authored inputs of `IGive` (`AutoMovieMotionReaction.ts:62-97`); no default notice delay, share, chest spread, or hand-sign side remain.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionReaction.test.ts` reads from the declaration that both feet stay and that the hips, the chest and the hand recover on one clock. No small case plays it.

- satisfied: false

# src/templates/expression/reaction/AutoMovieMotionReaction.ts#AutoMovieMotionReaction.stagger

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`stagger` returns one act that tips, steps after the weight and stands.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`notices`, `steps`, `tips`, `swings`, `settles`, `tipShare`, and `lift` are required authored inputs of `IStagger` (`AutoMovieMotionReaction.ts:141-190`); no default step list, durations, tip share, or foot lift remain.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionReaction.test.ts` reads from the declaration that the foot which left the ground catches each step. No small case plays a stagger.

- satisfied: false

# src/templates/expression/reaction/AutoMovieMotionReaction.ts#AutoMovieMotionReaction.fall

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`fall` returns one act that falls to the back or the front and stays.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`notices` and every beat duration, lean, joint bend, and knee/palm placement are required authored inputs of `IBackFall` / `IFrontFall` (`AutoMovieMotionReaction.ts:196-254`); no hardcoded fall timings, leans, bends, or contact places remain.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionReaction.test.ts` reads from the declaration which parts come to the ground in turn, onto the back and onto the front. No small case plays a fall.

- satisfied: false

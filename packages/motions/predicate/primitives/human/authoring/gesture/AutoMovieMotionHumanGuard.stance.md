# src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.ts#AutoMovieMotionHumanGuard.stance

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a side rule naming the stance foot; the compiler resolves which side the rule denotes for the entered performer.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Returns the literal stance side-rule object with the given foot unchanged, performing no lookup or body read.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGuard.stance declares: Names a lead or rear foot as a stance side rule. The public SDK test packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.test.ts ("stance names the lead or rear foot as a stance side rule") calls stance for lead and rear, checks each returns a fresh { type: "stance", foot } declaration carrying that foot.

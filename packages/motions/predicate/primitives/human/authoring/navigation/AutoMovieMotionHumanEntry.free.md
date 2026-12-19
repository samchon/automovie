# src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.ts#AutoMovieMotionHumanEntry.free

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares an entry requirement that the listed hands hold nothing and bear nothing as an entry requirement record for AutoMovieMotionHumanBase.entered, which the Motion compiler evaluates against the entry.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body returns the literal free requirement holding the supplied sides and performs no arithmetic or helper call; custody state is read only by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanEntry.free declares: It declares an entry requirement that the listed hands hold nothing and bear nothing as an entry requirement record for AutoMovieMotionHumanBase.entered, which the Motion compiler evaluates against the entry. The public SDK test packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.test.ts ("free refuses a hand that holds a prop and admits a free hand") verifies AutoMovieMotionHumanEntry.free through AutoMovieMotionCompiler.human: a left hand holding a cup is refused when required free on the require.free[0] affordance axis naming the prop, the opposite free hand is admitted, and free hands on an empty entry are admitted.

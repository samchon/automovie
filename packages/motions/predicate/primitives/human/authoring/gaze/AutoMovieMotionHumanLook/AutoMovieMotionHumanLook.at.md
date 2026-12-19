# src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.at

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPartLookAt declaration { type: "lookAt", props } with the caller's interval, target, recruit choices and movement; the Motion compiler turns eyes, head and trunk.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanLook.at is a one-line construction of the lookAt operation from props with no helper call or computation; the gaze outcome belongs to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanLook.at declares: Returns the IAutoMovieMotionHumanPartLookAt declaration { type: "lookAt", props } with the caller's interval, target, recruit choices and movement; the Motion compiler turns eyes, head and trunk. The public SDK feature cases in packages/motions/src/executable/cases/feature/gazeFeatures.ts ("gaze-look-refuses-unseen-target", "look", "aimed") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

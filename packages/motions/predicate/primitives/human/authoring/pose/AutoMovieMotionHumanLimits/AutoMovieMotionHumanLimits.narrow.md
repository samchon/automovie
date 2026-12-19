# src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.ts#AutoMovieMotionHumanLimits.narrow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartJointLimits declaration { type: "jointLimits", props } or, with a context, prepares it through src/internal/motion-compiler/coupled/prepareJointLimits.ts#prepareJointLimits after src/internal/motion-compiler/coupled/hatchJointLimits.ts#hatchJointLimits; the Motion compiler validates and applies narrowed ranges.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanLimits.narrow calls the Motion compiler's hatchJointLimits and prepareJointLimits services for prepared occurrences, or builds the literal jointLimits declaration for composition; it never compares or clamps joint values itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanLimits.narrow declares: Returns an IAutoMovieMotionHumanPartJointLimits declaration { type: "jointLimits", props } for the authored ranges or, with a context, prepares them through src/internal/motion-compiler/coupled/prepareJointLimits.ts#prepareJointLimits. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.test.ts ("narrow declares the authored ranges or prepares them and refuses an inverted or widened range") checks the declared jointLimits props and ranges, prepares it and checks the resulting limit spans the authored cast-to-free interval, and checks an inverted range and a range wider than the default body both refuse with parameter findings on jointLimits.props.joints.leftLowerArm.flexion.

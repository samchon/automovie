# src/primitives/human/authoring/pose/AutoMovieMotionHumanPortrait.ts#AutoMovieMotionHumanPortrait.contrapposto

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

It states a travel of the hips and a bend of the spine on one window. How the planted legs take the travel is the compiler's work.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The bearing leg, the travel in half-widths of the hips and the degrees of the bend are parameters without values of their own. Only the sign of the bend follows from the leg.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The portrait suite asks for the direction of the hips and the sign of the bend for either leg. The cases `showcase-model-editorial` and `showcase-model-lapel` ask for feet that stay under it, and nothing yet asks how far the hips went.

- satisfied: true

# src/primitives/human/authoring/pose/AutoMovieMotionHumanPortrait.ts#AutoMovieMotionHumanPortrait.turn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

It names a place to the side of the lens and lets the trunk turn face it. The compiler reads the lens and finds the yaw.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The degrees off the lens are the author's. The metre to the place is only where the direction is read and changes no angle.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The portrait suite asks that the turn is measured from the line to the lens. Both model cases of the showcase family ask which shoulder is the nearer one.

- satisfied: true

# src/primitives/human/authoring/pose/AutoMovieMotionHumanPortrait.ts#AutoMovieMotionHumanPortrait.face

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One look, one added angle of the head and one tilt share a window. Eyes and head are recruited by the compiler as for any other look.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The chin and the tilt are the author's, and a part that is not asked for is not declared.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The portrait suite asks which parts are declared and that the values arrive. The showcase cases ask that the head faces the lens while a pose is kept.

- satisfied: true

# src/primitives/human/authoring/pose/AutoMovieMotionHumanPortrait.ts#AutoMovieMotionHumanPortrait.daylight

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

It adds abduction at one shoulder on the window and leaves the rest of the arm hanging. The angle shows a wide gap beside a slim waist and none beside a broad one. The `@todo` at `daylight` waits for an arm led to a stated gap from the waist.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The side and the degrees are parameters; nothing is worked out from the waist or a coat.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The portrait suite asks for the arm, the degrees and a way back only where the pose ends. That light is seen beside the waist is not asked by any case.

- satisfied: true

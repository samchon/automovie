# src/templates/locomotion/terrain/AutoMovieMotionHumanAdHocSurface.ts#AutoMovieMotionHumanAdHocSurface.braceAndPassTightSpace

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.travel` between two surfaces without an arm swing, and a palm on each side of the chest where the arms are tucked there.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The route with its surfaces and leading shoulder, the arms and the lengths are parameters. The compiler turns the body as far as the gap needs.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `surface-pass-tight-space` asks for `walk` before `release`, for the breastbone past the gap at `release` and for the right shoulder ahead of the left between the walls. The passage with the arms at the sides has no case.

# src/templates/locomotion/terrain/AutoMovieMotionHumanAdHocSurface.ts#AutoMovieMotionHumanAdHocSurface.perchAndPropOnSurface

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.sitDown`, a trunk lean, a contact of each hand or elbow by the stated pose and a leg reach where the ankles are crossed.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The seat, the style, the hands, the ankles and the lengths are parameters. The lean of each style stands in `PERCHES`.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The four `surface-perch-*` cases ask only for `contact`, `seated` and `rise` in this order. A case has to ask for the pelvis on the edge, for the hands where each pose puts them and for the crossed ankles.

# src/templates/locomotion/terrain/AutoMovieMotionHumanAdHocSurface.ts#AutoMovieMotionHumanAdHocSurface.footPropAndStepRest

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` with the standing foot held and the other on the step, and a forearm on the thigh where it is asked.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The foot, the step's place, the forearm and the lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `surface-foot-prop` asks only for `rest` before `relax`. A case has to ask for the sole on the step and the forearm on the thigh.

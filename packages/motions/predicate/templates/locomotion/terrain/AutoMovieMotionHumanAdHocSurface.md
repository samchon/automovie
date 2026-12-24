# src/templates/locomotion/terrain/AutoMovieMotionHumanAdHocSurface.ts#AutoMovieMotionHumanAdHocSurface.braceAndPassTightSpace

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.travel` between two surfaces without an arm swing, and a palm on each side of the chest where the arms are tucked there.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The route with its surfaces and leading shoulder, the arms and the lengths are parameters. The compiler turns the body as far as the gap needs, and nothing here measures it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `surface-pass-tight-space` and `surface-pass-tight-space-arms-down` ask for `walk` before `release`, for a body at the end of the route at `release` and for the right shoulder ahead of the left between the walls. The first asks for a palm on each side of the chest all the way, the second for both palms below the hips.

Broken: the compiler refuses `between` of the route (`unplayedField.ts`), so neither case plays. Repair: play a travel between two surfaces, as the `@todo` at the function says, then run them.

- satisfied: false

# src/templates/locomotion/terrain/AutoMovieMotionHumanAdHocSurface.ts#AutoMovieMotionHumanAdHocSurface.perchAndPropOnSurface

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.sitDown`, a `Trunk.lean`, a contact of each hand or elbow by the stated pose and a `Reach.leg` where the ankles are crossed.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The seat, the style, the hands, the foot that crosses with its place, and the lengths are parameters. A named pose of the hands is a row of places, and `placed` takes any other places. `PERCHES` states the direction and angle of the lean of each style, and `lean` replaces either. With an elbow on something the lean is asked to keep it within reach, so no angle stands for that contact.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Every `surface-perch-*` case asks for `contact` before `seated`, for the seat of the body on the seat of the wall and for the base it ends on. Five ask for both hands or elbows where their pose puts them, `-placed` for one palm on the ledge and one on the knee. `-edge`, `-casual`, `-side-left` and `-side-right` ask for the direction and angle of the trunk. `-ankles-crossed-right` and `-left` ask for the sole on its place and the heel past the other one. `-stays` asks for a seated end.

Broken: `-elbowsonknees` waits for a lean that keeps an elbow's goal within reach, as the `@todo` at `elbowOn` says. The other cases are written, not run. Repair: play that lean, then run them all when the engine is finished.

- satisfied: false

# src/templates/locomotion/terrain/AutoMovieMotionHumanAdHocSurface.ts#AutoMovieMotionHumanAdHocSurface.footPropAndStepRest

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` with the standing foot held and the other on the step. Where it is asked, a `Reach.arm` lays the forearm on the thigh and a `Trunk.lean` bends the trunk as far as that needs.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The foot, the step's place, the forearm and the lengths are parameters. The bend of the trunk follows from the forearm's goal.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `surface-foot-prop-right` and `surface-foot-prop-left-upright` ask for `rest` before `relax`, for the sole flat on the step between them, for both feet on the floor before and after, and for a standing end. The first asks for the forearm on the thigh, the second for an upright trunk.

Broken: the first case waits for a lean that keeps a forearm's goal within reach, as the `@todo` in the function says. The second is written, not run. Repair: play that lean, then run both when the engine is finished.

- satisfied: false

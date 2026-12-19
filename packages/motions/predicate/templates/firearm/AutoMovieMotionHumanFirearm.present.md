# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.present

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes raise and presented phases with the shooting arm's reach to the sight line at the chosen carriage and a custody keep; the compiler solves the aim.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds literal raise 0.7 and default hold one phases, a look-along goal from FIREARM_POSES and the sight line, and a custody carry record without computing arm pose.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFirearm.present: Composes raise and presented phases with the shooting arm's reach to the sight line at the chosen carriage and a custody keep; the compiler solves the aim. It promises the gun in hand brought to the chosen carriage by `presented` and held there. The feature cases `firearm-present-aim`, `firearm-present-highReady` and `firearm-present-lowReady` in `packages/motions/src/executable/cases/feature/firearmFeatures.ts` present a pistol held by its grip toward a mark 5 m ahead and hold it 0.6 s, and require `presented` before the film end and the right hand gripping the gun at `presented`; they do not measure the sight line or the muzzle angle.

# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.present

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes `raise` and `presented` phases through `rangedPlay`, aligning the held handgun's `sight`-to-`frontSight` axis onto the authored `goal` via `Reach.arm` while keeping the gun carried in the shooting hand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Uses authored `goal`, `raise` and `hold` values directly with symbolic `holder` side selection and free-arm yields, without hardcoding carriage angles or presentation durations.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime case `present holds the front sight on authored aim and ready frames` in `packages/motions/src/templates/firearm/AutoMovieMotionHumanFirearm.test.ts` compiles `AutoMovieMotionHumanFirearm.present` across aim, high-ready and low-ready goals and checks decisive `presented` ordering and retained grip.

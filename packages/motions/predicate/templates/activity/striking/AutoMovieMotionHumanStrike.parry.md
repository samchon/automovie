# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.parry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Place the specified part of the blade on a drill line or track the opposing blade through the hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.parry` delegates to `meet('parry', p, p.line, ...)` with fixed `approach` and `hold` phases, composing `Base.entered`, `Custody.tool` and a live `Reach.arm` blade goal while leaving parry kinematics to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `weapon-strike-parry` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` closes the high outside line as a drill with a sword taken in the right hand and requires `strokeStart` before `stroke` and the hand still gripping the sword at `stroke`. The adjacent guard-to-parry replay checks the grip, point and edge as wrist control changes.

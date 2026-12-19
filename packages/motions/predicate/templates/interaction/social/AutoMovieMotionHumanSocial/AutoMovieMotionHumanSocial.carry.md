# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.carry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record casting `bearer` and `borne`, the bearer performing `bearing` and the carried person `borne` with shared carry, hold, mass, lift, setDown and down fields; the record connects the two registered laws.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanCoupledCarry.ts#humanCoupledCarry`, which copies the authored fields into literal bearing/borne action records; no support or lift pose is computed here, leaving the Motion compiler to solve the coupled bodies.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSocial.carry` keeps its promise: Motion template. It returns a mutual record casting `bearer` and `borne`, the bearer performing `bearing` and the carried person `borne` with shared carry, hold, mass, lift, setDown and down fields; the record connects the two registered laws. The namespace SDK cases in `packages/motions/src/executable/cases/feature/armWrestleFeatures.ts` (social-arm-wrestle-*-wins) and `packages/motions/src/executable/cases/feature/socialFeatures.ts` (social-toast-mimed, social-*) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.carry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record casting `bearer` and `borne`, the bearer performing `bearing` and the carried person `borne` with shared carry, hold, mass, lift, setDown and down fields; the record connects the two registered laws.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanCoupledCarry.ts#humanCoupledCarry`, which copies the authored fields into literal bearing/borne action records; no support or lift pose is computed here, leaving the Motion compiler to solve the coupled bodies.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.carry: Motion template. It returns a mutual record casting `bearer` and `borne`, the bearer performing `bearing` and the carried person `borne` with shared carry, hold, mass, lift, setDown and down fields; the record connects the two registered laws. No public test or feature case plays this record's cast: the promise that the borne person is lifted, carried for `hold` seconds and set down is unmeasured. The SDK test that compared the record's returned parameters with the passed ones was removed.

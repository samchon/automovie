# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.carry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record casting `bearer` and `borne`, the bearer performing `bearing` and the carried person `borne` with shared carry, hold, mass, lift, setDown and down fields; the record connects the two registered laws.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanCoupledCarry.ts#humanCoupledCarry`, which copies the authored fields into literal bearing/borne action records; no support or lift pose is computed here, leaving the Motion compiler to solve the coupled bodies.

# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.lightCigarette

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The lightCigarette declaration brings the lighter to a frame short of the lips.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanFace.lightCigarette` emits one frame-aligned `Reach.arm` goal to `p.target` using `tool(p, 'palm')` with zero stroke duration and decisive `atFlame`, leaving flame-clearance positioning to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime promise requires a gap between the palm and mouth at atFlame.

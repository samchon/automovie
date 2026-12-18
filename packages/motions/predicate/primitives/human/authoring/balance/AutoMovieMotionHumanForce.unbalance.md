# src/primitives/human/authoring/balance/AutoMovieMotionHumanForce.ts#AutoMovieMotionHumanForce.unbalance

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares an unbalancing pull as an exertForce operation whose force is left unset so the Motion compiler chooses the pull that breaks the partner's base at the window's end.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It returns the typed exertForce declaration from the authored partner, sites, hand, direction and window without calling helpers or computing the required force.

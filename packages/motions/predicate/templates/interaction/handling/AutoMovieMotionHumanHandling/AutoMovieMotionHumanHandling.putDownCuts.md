# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDownCuts

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It exposes the set-down action's prepared cut table for authoring or chaining, cloned from the declared `PUT_DOWN_CUTS` policy.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls no helper besides `structuredClone` on `src/internal/put-down/PUT_DOWN_CUTS.ts#PUT_DOWN_CUTS`; it performs no calculation, and the Motion compiler applies the cuts.

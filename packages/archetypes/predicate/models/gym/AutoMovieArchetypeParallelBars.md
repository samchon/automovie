# src/models/gym/AutoMovieArchetypeParallelBars.ts#AutoMovieArchetypeParallelBars.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Gymnastics' bars have oval rails, a dip station's are round. Each rail stands on two posts and a girder. Crossbars tie the girders of gymnastics' bars at both ends, and a dip station has feet outward, so the way in stays open. The rails do not bend: `src/internal/suspended-apparatus/declareParallelBars.ts` names the engine's elastic rod, which replaces them.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The norm gives the upper edge, so a law takes half the rail's rise off it to find the axis. Sizes left out are drawn within the norm's tolerances. Inequalities written by hand in `src/internal/suspended-apparatus/createParallelBarsArchetype.ts` keep the posts under the rails and on their girders; geometry's relation between parts replaces them.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit tests take gymnastics' bars at two seeds and low ones at an author's own sizes, follow each post from its girder to its rail and each crossbar between the girders. They stand two dip stations on feet outward, and refuse girders that would meet and posts beyond the rail. A mechanism test reads the oval's section and its upper edge. The gym case spaces the two axes. Until continuous integration runs them on this source, the section stays open.

- satisfied: false

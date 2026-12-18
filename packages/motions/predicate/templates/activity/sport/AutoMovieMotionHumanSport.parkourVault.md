# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.parkourVault

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the parkour step-vault phases with the crossing primitive's palm and foot supports through to the far-side landing and stand; the compiler solves the supporting contacts and vault path.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Takes the clock and operation returned by AutoMovieMotionHumanCrossing.prepareVault and passes them to performLayered with the end renamed vaultStood, adding no vault computation.

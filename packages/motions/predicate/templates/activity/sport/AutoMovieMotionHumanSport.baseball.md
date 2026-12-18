# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.baseball

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the chosen baseball fielding crouch, ground-ball reception or batting stance by delegating to the position or implement-address template; the compiler solves the stance, glove or bat pose.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Switches on the authored position kind, adds the literal family baseball and optional implement bat field, and forwards to playImplementAddress or playBaseballPosition without computing pose.

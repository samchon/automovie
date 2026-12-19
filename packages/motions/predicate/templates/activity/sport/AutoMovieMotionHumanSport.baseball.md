# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.baseball

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the chosen baseball fielding crouch, ground-ball reception or batting stance by delegating to the position or implement-address template; the compiler solves the stance, glove or bat pose.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Switches on the authored position kind, adds the literal family baseball and optional implement bat field, and forwards to playImplementAddress or playBaseballPosition without computing pose.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSport.baseball: Composes the chosen baseball fielding crouch, ground-ball reception or batting stance by delegating to the position or implement-address template; the compiler solves the stance, glove or bat pose. It promises a fielding position the body sinks into, holds and stands up from. The feature cases `sport-baseball-catcherCrouch` and `sport-baseball-groundBall` in `packages/motions/src/executable/cases/feature/sportFeatures.ts` hold each position 0.5 s, the catcher with the glove target of the public contract's example, and require `set`, `ready` and `relax` in that order, the hips at least 0.2 m lower at `ready` than at the film start, and a standing end.

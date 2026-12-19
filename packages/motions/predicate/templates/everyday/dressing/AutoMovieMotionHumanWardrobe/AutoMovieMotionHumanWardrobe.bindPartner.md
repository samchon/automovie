# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.bindPartner

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared restraint action from src/internal/apparel/bindPartner.ts#bindPartner for a held restraint tied on another performer, composing reach, tie-stroke and slack-link declarations; the Motion compiler solves both performers.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanWardrobe.bindPartner calls prepareBindPartner, a declaration composer that emits the authored restraint phases, contacts and custody effects without computing partner clearance or hand paths.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanWardrobe.bindPartner` lays a held restraint on a partner's named region and ties it to a second region or target within the declared slack, transferring wear at stroke and keeping binding contacts while refusing an absent partner; its test `dressPartner, bindPartner and coatPartner reach the partner region and transfer on their cue` in `packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.test.ts` verifies stroke decisiveness, restraint wear, binding contacts and the absent-partner refusal.

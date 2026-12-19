# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.bindPartner

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared restraint action from src/internal/apparel/bindPartner.ts#bindPartner for a held restraint tied on another performer, composing reach, tie-stroke and slack-link declarations; the Motion compiler solves both performers.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanWardrobe.bindPartner calls prepareBindPartner, a declaration composer that emits the authored restraint phases, contacts and custody effects without computing partner clearance or hand paths.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanWardrobe.bindPartner declares: Returns the prepared restraint action from src/internal/apparel/bindPartner.ts#bindPartner for a held restraint tied on another performer, composing reach, tie-stroke and slack-link declarations; the Motion compiler solves both performers. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.

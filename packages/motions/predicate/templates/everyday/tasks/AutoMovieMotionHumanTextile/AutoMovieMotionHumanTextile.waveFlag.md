# src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.waveFlag

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared flag-staff wave from src/internal/textile-actions/waveStaff.ts#waveStaff for the held staff, flag, leading side, frame and outward, inward and settle staff poses.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanTextile.waveFlag calls waveStaff, which emits the held staff pose keys, flag hoist bind and phase declarations from parameters; the Motion compiler solves the staff and arm motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanTextile.waveFlag` swings a held staff through extended, reversed and settled poses so the attached soft flag follows its hoist while the staff stays in the waving hand; its test `waves a held staff flag through extended, reversed and settled poses` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTextile.test.ts` verifies decisive reversed, cue order, staff hold persistence, longer outward timing shifting all cues, and a moved closing pose changing tracks.

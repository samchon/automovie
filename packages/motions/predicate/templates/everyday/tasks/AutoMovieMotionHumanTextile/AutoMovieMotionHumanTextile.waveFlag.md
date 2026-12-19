# src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.waveFlag

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared flag-staff wave from src/internal/textile-actions/waveStaff.ts#waveStaff for the held staff, flag, leading side, frame and outward, inward and settle staff poses.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanTextile.waveFlag calls waveStaff, which emits the held staff pose keys, flag hoist bind and phase declarations from parameters; the Motion compiler solves the staff and arm motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK test `waves a held staff flag through extended, reversed and settled poses` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTextile.test.ts` drives `AutoMovieMotionHumanTextile.waveFlag` with a held staff and attached soft flag through extended/reversed/settled keys, checking decisive reversed, ordered event times, the staff remaining held, longer outward timing shifting all cues, and a moved closing pose changing tracks.

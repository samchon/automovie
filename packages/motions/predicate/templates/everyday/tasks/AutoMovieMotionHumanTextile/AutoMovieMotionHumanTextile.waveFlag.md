# src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.waveFlag

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared flag-staff wave from src/internal/textile-actions/waveStaff.ts#waveStaff for the held staff, flag, leading side, frame and outward, inward and settle staff poses.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanTextile.waveFlag calls waveStaff, which emits the held staff pose keys, flag hoist bind and phase declarations from parameters; the Motion compiler solves the staff and arm motion.

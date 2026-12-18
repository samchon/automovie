# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.takeMedicine

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held medicine cup's raise, tip, dwell and lower through authored mouth-frame atLips, tipped and lowered poses as a custodyMove path, decisive at `tipped`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/physical-care/prepareHumanMedicineAction.ts#prepareHumanMedicineAction`, which only builds the literal custodyMove pose path and binds the authored phase lengths to the precompiled `MEDICINE` template. The Motion compiler solves the cup, hand and head approach.

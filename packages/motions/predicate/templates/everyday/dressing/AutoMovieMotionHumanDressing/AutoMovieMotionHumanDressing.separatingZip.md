# src/templates/everyday/dressing/AutoMovieMotionHumanDressing.ts#AutoMovieMotionHumanDressing.separatingZip

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared separating-zip action from src/internal/fastening/prepareSeparatingZipAction.ts#prepareSeparatingZipAction for the fixed retainer, pin and pull sliders, composing supplied approach, stroke and settle phases; the Motion compiler solves the hands and contacts.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanDressing.separatingZip calls prepareSeparatingZipAction, which only composes authored phase lengths, grip/reach/contact declarations and custody handoff through the Motion compiler; it computes no hand path or clearance.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanDressing.separatingZip declares: Returns the prepared separating-zip action from src/internal/fastening/prepareSeparatingZipAction.ts#prepareSeparatingZipAction for the fixed retainer, pin and pull sliders, composing supplied approach, stroke and settle phases; the Motion compiler solves the The public SDK feature cases in packages/motions/src/executable/cases/feature/fastenFeatures.ts ("dress-separating-zip-close", "zip", "button") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

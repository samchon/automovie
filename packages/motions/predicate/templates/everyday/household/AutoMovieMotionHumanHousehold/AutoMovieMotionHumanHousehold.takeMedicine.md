# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.takeMedicine

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held medicine cup's raise, tip, dwell and lower through authored mouth-frame atLips, tipped and lowered poses as a custodyMove path, decisive at `tipped`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cup path repeats the tipped pose at the start of lowering. The compiler binds the mouth frame.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHousehold.takeMedicine: Motion template. It composes a held medicine cup's raise, tip, dwell and lower through authored mouth-frame atLips, tipped and lowered poses as a custodyMove path, decisive at `tipped`. The feature case `household-take-medicine` in `packages/motions/src/executable/cases/feature/householdFeatures.ts` has an average performer stand 0.3 seconds, pick up a stock pour-vessel cup from the bench beside the right hand by its `handle`, and play `takeMedicine` of it with the right hand in the `mouth` site frame. `atLips` puts the cup's `lip` on the frame origin upright with the lip toward the face, `tipped` tips it 30 degrees about that lip toward the face, and `lowered` brings it 0.15 m out and 0.25 m down. The raise takes 0.8 seconds, the tip 0.4, the dwell 0.5 and the lowering 0.7. It requires `atLips`, `tipped` and `lower` in that order, the cup's `lip` site to meet the mouth region at `atLips` and at `tipped`, and the right hand to grip the cup at the end of the film.

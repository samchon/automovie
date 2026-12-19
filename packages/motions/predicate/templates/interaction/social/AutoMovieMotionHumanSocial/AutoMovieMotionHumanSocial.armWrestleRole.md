# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.armWrestleRole

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It plays one seated role of an arm wrestle with arms clasped over a table, sway, winner's press and pin; `src/internal/coupled-choreography/playArmWrestle.ts#playArmWrestle` builds the shared `armWrestle` meeting, the agreed role phases, the right `Reach.arm` clasp/pin stages with elbow brace, and the clasp effect, then calls `performMutual`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `playArmWrestle` helper only forms declaration data (meeting share roles, phase lengths as fractions of the authored struggle timing, turn-frame stages, elbow meeting targets and clasp timing) and passes them to `src/internal/layered-action/performMutual.ts#performMutual`; the Motion compiler solves the arms, brace and contact.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.armWrestleRole: Motion template. It plays one seated role of an arm wrestle with arms clasped over a table, sway, winner's press and pin; `src/internal/coupled-choreography/playArmWrestle.ts#playArmWrestle` builds the shared `armWrestle` meeting, the agreed role phases, the right `Reach.arm` clasp/pin stages with elbow brace, and the clasp effect, then calls `performMutual`. The feature cases `social-arm-wrestle-one-wins` and `social-arm-wrestle-other-wins` in `packages/motions/src/executable/cases/feature/armWrestleFeatures.ts` play `armWrestleRole` for both seated performers on one clock. Each requires `a`'s `set`, `go`, `turn`, `pin` and `relax` in that order, the authored struggle, press and hold seconds between them, and both right palms to meet flat at `set`. Neither case reads which hand is pressed down or whether the elbows stay on the table.

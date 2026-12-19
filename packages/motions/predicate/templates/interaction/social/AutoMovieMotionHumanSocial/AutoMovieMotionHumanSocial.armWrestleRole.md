# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.armWrestleRole

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It plays one seated role of an arm wrestle with arms clasped over a table, sway, winner's press and pin; `src/internal/coupled-choreography/playArmWrestle.ts#playArmWrestle` builds the shared `armWrestle` meeting, the agreed role phases, the right `Reach.arm` clasp/pin stages with elbow brace, and the clasp effect, then calls `performMutual`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `playArmWrestle` helper only forms declaration data (meeting share roles, phase lengths as fractions of the authored struggle timing, turn-frame stages, elbow meeting targets and clasp timing) and passes them to `src/internal/layered-action/performMutual.ts#performMutual`; the Motion compiler solves the arms, brace and contact.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSocial.armWrestleRole` keeps its promise: Motion template. It plays one seated role of an arm wrestle with arms clasped over a table, sway, winner's press and pin; `src/internal/coupled-choreography/playArmWrestle.ts#playArmWrestle` builds the shared `armWrestle` meeting, the agreed role phases, the right `Reach.arm` clasp/pin stages with elbow brace, and the clasp effect, then calls `performMutual`. The SDK test coverage in `packages/motions/src/executable/cases/feature/armWrestleFeatures.ts` (social-arm-wrestle-*-wins) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.

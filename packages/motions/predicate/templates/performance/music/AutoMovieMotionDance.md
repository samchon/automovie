# src/templates/performance/music/AutoMovieMotionDance.ts#AutoMovieMotionDance.steps

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares each leaving, passing and footfall by name with the passing of the support, the contacts of every part and the closing stand (`AutoMovieMotionDance.ts:110-151`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`lift` and `air` are required authored inputs of `ISteps`; step timings, swing clearance, and closing stands follow from the authored inputs. Broken: the builder carries what bears each foot from step to step and looks for the next step of the same foot (`AutoMovieMotionDance.ts:130-144,196-213`). Repair: a general relation that holds a foot until it leaves again.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionDance.test.ts` reads from the declaration the times of the steps and that a foot bears from its footfall to its next step, a ball step on its toes until the dance closes. `AutoMovieMotionDance.bodies.test.ts` plays `steps`. Broken: cases of that file failed in CI job 161541813975 on `2619dfed0b8`, and no passing run on the current revision is established.

- satisfied: false

# src/templates/performance/music/AutoMovieMotionDance.ts#AutoMovieMotionDance.sway

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One group declares the feet that bear, the entry, the repeated hip cycle and the closing on the authored beats (`AutoMovieMotionDance.ts:180-267`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cycle positions are data of the action scaled by the authored `aside` and `sinks`, and the period and the halves of a beat are declared sums that the compiler reads (`AutoMovieMotionDance.ts:256-358`). `AutoMovieMotionPassage.repeat` delegates duplicate moment checking to the compiler (`AutoMovieMotionPassage.repeat.test.ts`), and `act` places statements into one labelled group without rewriting (`src/internal/statement/labelled.test.ts`, `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionDance.test.ts` reads from the declaration the cycle, the names of every beat and rise and which parts of the feet bear. `AutoMovieMotionDance.bodies.test.ts` and `AutoMovieMotionDance.manner.test.ts` play `sway`. Broken: cases of both files failed in CI job 161541813975 on `2619dfed0b8`, and no passing run on the current revision is established.

- satisfied: false


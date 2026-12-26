# src/models/sport/equipment/AutoMovieArchetypeRunnerSled.ts#AutoMovieArchetypeRunnerSled.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

In `src/internal/sport-implements/declareRunnerSled.ts`, `leftRunner` and `rightRunner` declare `bends` driven by the `steering` hinge (`held: "first"`, carrying each runner's front curl) so the steel runners flex horizontally in sync with the steering bar.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No expression in the 23 source files it reaches was found to compute mass, support, clearance, fit or placement. Their arithmetic composes authored sizes.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/executable/cases/glidingCases.ts` (`gliding-runner-sled-*` in `listArchetypeCases.test.ts`) and `src/executable/cases/archetypeFamilies.test.ts` (`AutoMovieArchetypeRunnerSled`) passed locally under `--maxWorkers=1` after the `39a38d8cee` `declareRunnerSled.ts` edits. The case harness reads the model's mass, the ends of its finite joint travels and its sites. A faulty case or test expects the finding for an input it cannot honour, and each parameter is named by a test, case, input table or band.

- satisfied: true

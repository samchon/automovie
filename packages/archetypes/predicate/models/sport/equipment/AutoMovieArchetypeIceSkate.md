# src/models/sport/equipment/AutoMovieArchetypeIceSkate.ts#AutoMovieArchetypeIceSkate.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

In `src/internal/sport-implements/declareIceSkate.ts:197-210`, the ankle shell turns as one stiff piece and lifts off the heel, which leaves a gap. Engine-blocked: `ankle-shell` is a hollow walled `extrusion` (`wall: { thickness }`) whose prism cells lie in parallel around the ankle, whereas `packages/geometry/src/internal/model-runtime/bendModel.ts:40-97` (`cellCourse.ts:43`) only bends single-course slender shapes sequentially (`start += course.length`), and `formedExtrusion.ts:28-36` (`formedForms.ts:16`) only morphs flat-depth 2D outlines while keeping solids rigid. Repair requires engine bend support for hollow walled collars over a joint.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No expression in the 19 source files it reaches was found to compute mass, support, clearance, fit or placement. Their arithmetic composes authored sizes. The 6 hand-written constraint rows in those files bound the order and containment of those sizes for the compiler to check.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/executable/cases/glidingCases.ts` calls it and passed in CI run 51805852049 at `5800ea4073`; the archetypes source it reaches is unchanged since. The case harness reads the model's mass, the ends of its finite joint travels and its sites. A faulty case or test expects the finding for an input it cannot honour, and each parameter is named by a test, case, input table or band. Engine packages changed after that run and were not run again.

- satisfied: true

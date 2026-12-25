# src/generation/anatomy/AutoMovieHumanMeasurements.ts#AutoMovieHumanMeasurements.convert

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the functions of its import closure of 87 files and the documentation of its data tables. No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/internal/arm/shoulder-datum/HUMAN_SHOULDER_DATUM_FORWARD.ts:3` is an estimate from two reference bodies and states no build or age that it holds for. Repair: base it on a survey or state its range.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/internal/parameter-resolution/inferHumanBody.ts:29` and `:35` call `readHumanMeasures` without `notes`, so an across-back shoulder width that cannot be met is dropped without a finding. `src/internal/body-anatomy/body-anatomy/humanBodyAnatomyPrepare.ts:48` ignores a stated share of fat that implies a mass of zero or less, without a finding. `src/internal/measure-estimate/createHumanPerson.ts:23` passes a percentile share to `normalQuantile` unchecked: its iteration gives NaN for a share outside [0, 1] and about 7.9 standard deviations for 0 or 1, with no finding. 2 further places of this kind are in the closure. Repair: pass the notes and return them; report it; refuse or report a share outside (0, 1).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/internal/parameter-resolution/convertHumanMeasurements.test.ts`, `packages/human/src/internal/parameter-resolution/resolveHumanParameters.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

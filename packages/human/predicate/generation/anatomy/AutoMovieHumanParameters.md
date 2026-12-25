# src/generation/anatomy/AutoMovieHumanParameters.ts#AutoMovieHumanParameters.admit

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the functions of its import closure of 81 files and the documentation of its data tables. No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/internal/arm/shoulder-datum/HUMAN_SHOULDER_DATUM_FORWARD.ts:3` is an estimate from two reference bodies and states no build or age that it holds for. Repair: base it on a survey or state its range.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/internal/measure-estimate/createHumanPerson.ts:23` passes a percentile share to `normalQuantile` unchecked: its iteration gives NaN for a share outside [0, 1] and about 7.9 standard deviations for 0 or 1, with no finding. `src/internal/body-anatomy/body-anatomy/humanBodyAnatomyPrepare.ts:48` ignores a stated share of fat that implies a mass of zero or less, without a finding. `src/internal/body-anatomy/body-fat/humanBodyFatNavy.ts:52` clamps the computed body fat to 3 to 70 percent without a finding. 1 further places of this kind are in the closure. Repair: refuse or report a share outside (0, 1); report it; report the clamp.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/internal/parameter-resolution/admitHumanParameters.test.ts`, `packages/human/src/internal/parameter-resolution/decodeHumanParameters.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

# src/generation/anatomy/AutoMovieHumanParameters.ts#AutoMovieHumanParameters.decode

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the functions of its import closure of 86 files and the documentation of its data tables. No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/internal/skin-marks/HUMAN_SKIN_MARK_KINDS.ts:9-11` states its numbers per area or body as estimates judged by eye on one face and body, and no build, sex or age that they hold for. `src/internal/arm/shoulder-datum/HUMAN_SHOULDER_DATUM_FORWARD.ts:3` is an estimate from two reference bodies and states no build or age that it holds for. Repair: judge them on unrelated people and state the range; base it on a survey or state its range.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/internal/measure-estimate/createHumanPerson.ts:23` passes a percentile share to `normalQuantile` unchecked: its iteration gives NaN for a share outside [0, 1] and about 7.9 standard deviations for 0 or 1, with no finding. `src/internal/body-anatomy/body-anatomy/humanBodyAnatomyPrepare.ts:48` ignores a stated share of fat that implies a mass of zero or less, without a finding. `src/internal/body-anatomy/body-fat/humanBodyFatNavy.ts:52` clamps the computed body fat to 3 to 70 percent without a finding. 1 further places of this kind are in the closure. Repair: refuse or report a share outside (0, 1); report it; report the clamp.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/internal/parameter-resolution/admitHumanParameters.test.ts`, `packages/human/src/internal/parameter-resolution/decodeHumanParameters.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

# src/generation/anatomy/AutoMovieHumanParameters.ts#AutoMovieHumanParameters.estimateBody

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the functions of its import closure of 60 files and the documentation of its data tables. No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/internal/arm/shoulder-datum/HUMAN_SHOULDER_DATUM_FORWARD.ts:3` is an estimate from two reference bodies and states no build or age that it holds for. Repair: base it on a survey or state its range.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/internal/parameter-resolution/inferHumanBody.ts:29` and `:35` call `readHumanMeasures` without `notes`, so an across-back shoulder width that cannot be met is dropped without a finding. The code it imports calls host math that is not exactly rounded at `src/internal/body-anatomy/body-box/humanBodyBoxRange.ts:15` (`Math.hypot`), `src/internal/humanoid-rom/measureShoulderBorder.ts:56` (`Math.sin`), `src/internal/humanoid-rom/measureShoulderBorder.ts:57` (`Math.sin`) and 12 further places. Repair: pass the notes and return them; take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. `packages/human/src/internal/parameter-resolution/estimateHumanBody.test.ts` calls the public namespace for both sexes, ages 9 to 70, masses 60 to 140 kg and varied statures and girths, and shows the reason for each missing value (covariates, unmodelled, conflict). The CI human test job of commit 97902ee439 (run 51835453079) had not finished when this was written. Repair: record a passing run of this test.

- satisfied: false

# src/generation/anatomy/AutoMovieHumanParameters.ts#AutoMovieHumanParameters.fromRecord

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the functions of its import closure of 29 files and the documentation of its data tables. No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/internal/arm/shoulder-datum/HUMAN_SHOULDER_DATUM_FORWARD.ts:3` is an estimate from two reference bodies and states no build or age that it holds for. Repair: base it on a survey or state its range.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/internal/measure-estimate/createHumanPerson.ts:23` passes a percentile share to `normalQuantile` unchecked: its iteration gives NaN for a share outside [0, 1] and about 7.9 standard deviations for 0 or 1, with no finding. `src/internal/body-anatomy/body-anatomy/humanBodyAnatomyPrepare.ts:48` ignores a stated share of fat that implies a mass of zero or less, without a finding. `src/internal/body-anatomy/body-fat/humanBodyFatNavy.ts:52` clamps the computed body fat to 3 to 70 percent without a finding. 1 further places of this kind are in the closure. Repair: refuse or report a share outside (0, 1); report it; report the clamp.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/motions/src/internal/test/staging/placePerson.ts`, `packages/motions/src/primitives/target/AutoMovieMotionReach.bodies.test.ts`, `packages/motions/src/primitives/target/AutoMovieMotionStrike.bodies.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

# src/generation/anatomy/AutoMovieHumanParameters.ts#AutoMovieHumanParameters.limits

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the functions of its import closure of 48 files and the documentation of its data tables. No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Holds. It lists what the field rules state, with their units; it has no constant of its own. A range stands only where the meaning of a field bounds it (`src/internal/parameter-resolution/HUMAN_PARAMETER_FIELDS.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. The code it imports calls host math that is not exactly rounded at `src/internal/body-anatomy/body-box/humanBodyBoxRange.ts:15` (`Math.hypot`), `src/internal/humanoid-rom/measureShoulderBorder.ts:56` (`Math.sin`), `src/internal/humanoid-rom/measureShoulderBorder.ts:57` (`Math.sin`) and 12 further places. Repair: take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false

# src/generation/anatomy/AutoMovieHumanParameters.ts#AutoMovieHumanParameters.replay

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the functions of its import closure of 91 files and the documentation of its data tables. No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/internal/arm/shoulder-datum/HUMAN_SHOULDER_DATUM_FORWARD.ts:3` is an estimate from two reference bodies and states no build or age that it holds for. Repair: base it on a survey or state its range.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/internal/body-anatomy/body-anatomy/humanBodyAnatomyPrepare.ts:48` ignores a stated share of fat that implies a mass of zero or less, without a finding. `src/internal/parameter-resolution/inferHumanBody.ts:29` and `:35` call `readHumanMeasures` without `notes`, so an across-back shoulder width that cannot be met is dropped without a finding. `src/internal/body-anatomy/body-fat/humanBodyFatNavy.ts:52` clamps the computed body fat to 3 to 70 percent without a finding. 2 further places of this kind are in the closure. Repair: report it; pass the notes and return them; report the clamp.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/internal/parameter-resolution/resolveHumanParameters.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

# src/generation/anatomy/AutoMovieHumanParameters.ts#AutoMovieHumanParameters.resolve

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the functions of its import closure of 86 files and the documentation of its data tables. No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/internal/arm/shoulder-datum/HUMAN_SHOULDER_DATUM_FORWARD.ts:3` is an estimate from two reference bodies and states no build or age that it holds for. Repair: base it on a survey or state its range.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/internal/parameter-resolution/inferHumanBody.ts:29` and `:35` call `readHumanMeasures` without `notes`, so an across-back shoulder width that cannot be met is dropped without a finding. `src/internal/body-anatomy/body-anatomy/humanBodyAnatomyPrepare.ts:48` ignores a stated share of fat that implies a mass of zero or less, without a finding. `src/internal/measure-estimate/createHumanPerson.ts:23` passes a percentile share to `normalQuantile` unchecked: its iteration gives NaN for a share outside [0, 1] and about 7.9 standard deviations for 0 or 1, with no finding. 2 further places of this kind are in the closure. Repair: pass the notes and return them; report it; refuse or report a share outside (0, 1).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/internal/parameter-resolution/resolveHumanParameters.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

# src/generation/anatomy/AutoMovieHumanParameters.ts#AutoMovieHumanParameters.restore

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the functions of its import closure of 83 files and the documentation of its data tables. No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/internal/arm/shoulder-datum/HUMAN_SHOULDER_DATUM_FORWARD.ts:3` is an estimate from two reference bodies and states no build or age that it holds for. Repair: base it on a survey or state its range.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/internal/measure-estimate/createHumanPerson.ts:23` passes a percentile share to `normalQuantile` unchecked: its iteration gives NaN for a share outside [0, 1] and about 7.9 standard deviations for 0 or 1, with no finding. `src/internal/body-anatomy/body-anatomy/humanBodyAnatomyPrepare.ts:48` ignores a stated share of fat that implies a mass of zero or less, without a finding. `src/internal/body-anatomy/body-fat/humanBodyFatNavy.ts:52` clamps the computed body fat to 3 to 70 percent without a finding. 1 further places of this kind are in the closure. Repair: refuse or report a share outside (0, 1); report it; report the clamp.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/internal/parameter-resolution/decodeHumanParameters.test.ts`, `packages/human/src/internal/parameter-resolution/resolveHumanParameters.test.ts`, `packages/human/src/internal/parameter-resolution/restoreHumanBodyEstimate.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

# src/generation/anatomy/AutoMovieHumanParameters.ts#AutoMovieHumanParameters.restoreBodyEstimate

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the functions of its import closure of 61 files and the documentation of its data tables. No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/internal/arm/shoulder-datum/HUMAN_SHOULDER_DATUM_FORWARD.ts:3` is an estimate from two reference bodies and states no build or age that it holds for. Repair: base it on a survey or state its range.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/internal/parameter-resolution/inferHumanBody.ts:29` and `:35` call `readHumanMeasures` without `notes`, so an across-back shoulder width that cannot be met is dropped without a finding. The code it imports calls host math that is not exactly rounded at `src/internal/body-anatomy/body-box/humanBodyBoxRange.ts:15` (`Math.hypot`), `src/internal/humanoid-rom/measureShoulderBorder.ts:56` (`Math.sin`), `src/internal/humanoid-rom/measureShoulderBorder.ts:57` (`Math.sin`) and 12 further places. Repair: pass the notes and return them; take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. `packages/human/src/internal/parameter-resolution/restoreHumanBodyEstimate.test.ts` calls the public namespace for both sexes and ages 0, 35 and 38 with mass and BMI, and checks each failure with its error path. The CI human test job of commit 97902ee439 (run 51835453079) had not finished when this was written. Repair: record a passing run of this test.

- satisfied: false

# src/generation/anatomy/AutoMovieHumanParameters.ts#AutoMovieHumanParameters.units

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the functions of its import closure of 48 files and the documentation of its data tables. No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Holds. It lists what the field rules state, with their units; it has no constant of its own. A range stands only where the meaning of a field bounds it (`src/internal/parameter-resolution/HUMAN_PARAMETER_FIELDS.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. The code it imports calls host math that is not exactly rounded at `src/internal/body-anatomy/body-box/humanBodyBoxRange.ts:15` (`Math.hypot`), `src/internal/humanoid-rom/measureShoulderBorder.ts:56` (`Math.sin`), `src/internal/humanoid-rom/measureShoulderBorder.ts:57` (`Math.sin`) and 12 further places. Repair: take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false

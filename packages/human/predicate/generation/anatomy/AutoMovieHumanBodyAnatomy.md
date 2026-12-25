# src/generation/anatomy/AutoMovieHumanBodyAnatomy.ts#AutoMovieHumanBodyAnatomy.resolve

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the functions of its import closure of 22 files and the documentation of its data tables. No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/internal/arm/shoulder-datum/HUMAN_SHOULDER_DATUM_FORWARD.ts:3` is an estimate from two reference bodies and states no build or age that it holds for. Repair: base it on a survey or state its range.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. Invalid stated measures are refused with `RangeError` in `src/internal/body-anatomy/body-anatomy/humanBodyAnatomyPrepare.ts`, and `humanBodyFatNavy.ts` and `humanBodyBoxRange.ts` now use `AutoMovieGeometryMath` and record clamp findings when a `notes` sink is passed, but `resolve` returns measures only and has no channel for diagnostic notes (unreachable shoulder width, non-positive fat-derived mass, or clamped US Navy body fat). Repair: return diagnostic findings beside the measures.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/internal/test/people/createRegisteredHumanSurvey.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

# src/generation/anatomy/AutoMovieHumanBodyAnatomy.ts#AutoMovieHumanBodyAnatomy.sexOf

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the 2 files of its import closure (`AutoMovieHumanBodyAnatomy.ts`, `humanBodyAnatomySexOf.ts`). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Holds. The one law is that an unstated sex resolves to female, stated on `src/internal/body-anatomy/body-anatomy/humanBodyAnatomySexOf.ts`. It has no constant and scales no length.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Holds. A pure read of the stated field. The female default is the documented law of the function, not a repair of an unmet request.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false

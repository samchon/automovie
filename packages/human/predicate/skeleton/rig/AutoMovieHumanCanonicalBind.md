# src/skeleton/rig/AutoMovieHumanCanonicalBind.ts#AutoMovieHumanCanonicalBind.of

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. I read the public source, but not all of its import closure: 59 of 112 files (4528 lines in the closure) are unread, such as `humanBodyLawPrepareSources.ts`, `humanCanonicalBindFromSources.ts`, `humanBodySourcesCreate.ts`, 56 more. A branch or stored table for one person cannot be ruled out. Repair: read those files and judge them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/internal/arm/shoulder-datum/HUMAN_SHOULDER_DATUM_FORWARD.ts:3` is an estimate from two reference bodies and states no build or age that it holds for. Repair: base it on a survey or state its range.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/internal/body-anatomy/body-anatomy/humanBodyAnatomyPrepare.ts:48` ignores a stated share of fat that implies a mass of zero or less, without a finding. `src/internal/body-anatomy/body-fat/humanBodyFatNavy.ts:52` clamps the computed body fat to 3 to 70 percent without a finding. The code it imports calls host math that is not exactly rounded at `src/internal/body-anatomy/body-fat/humanBodyFatNavy.ts:33` (`Math.log10`), `src/internal/body-anatomy/body-fat/humanBodyFatNavy.ts:34` (`Math.log10`), `src/internal/body-anatomy/body-fat/humanBodyFatNavy.ts:39` (`Math.log10`) and 37 further places. Repair: report it; report the clamp; take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false

# src/executable/shapeSubjects.ts#subjects

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. I read the public source, but not all of its import closure: 160 of 218 files (10756 lines in the closure) are unread, such as `F1_PARAMETERS.ts`, `humanCanonicalJointsOf.ts`, `readHumanFingerGirths.ts`, 157 more. A branch or stored table for one person cannot be ruled out. Repair: read those files and judge them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/executable/capture/HUMAN_CAPTURE_RASTER.ts:2` sets 960 px and states no origin. `src/executable/createHumanMatrixStage.ts:64` sets the near plane at 0.05 m and `:90` the widest hollow at 0.04 m (ESTIMATE); neither scales with the figure. `src/internal/arm/shoulder-datum/HUMAN_SHOULDER_DATUM_FORWARD.ts:3` is an estimate from two reference bodies and states no build or age that it holds for. Repair: state why this resolution; state both as shares of the figure's size; base it on a survey or state its range.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/internal/body-anatomy/body-anatomy/humanBodyAnatomyPrepare.ts:48` ignores a stated share of fat that implies a mass of zero or less, without a finding. `src/internal/body-anatomy/body-fat/humanBodyFatNavy.ts:52` clamps the computed body fat to 3 to 70 percent without a finding. The code it imports calls host math that is not exactly rounded at `src/executable/createHumanMatrixStage.ts:77` (`Math.log2`), `src/internal/body-anatomy/body-fat/humanBodyFatNavy.ts:33` (`Math.log10`), `src/internal/body-anatomy/body-fat/humanBodyFatNavy.ts:34` (`Math.log10`) and 59 further places. Repair: report it; report the clamp; take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false

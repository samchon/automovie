# src/templates/locomotion/walking/AutoMovieMotionTraversal.ts#AutoMovieMotionTraversal.trayCarry

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`trayCarry` declares one public `AutoMovieMotionPosture.phase` recipe in O(1) declaration size using `repeat: { count, cycle: [beatFor(first, false), beatFor(second, false)], last: [beatFor(first, true), beatFor(second, true)] }` and a `settle` beat, forwarding authored `duration`, `travel: distance`, `support`, `lift` and `steps` unchanged with zero local JS arithmetic. `phaseBody.legChains`, `phaseBody.legPair`, `phaseBody.trayCarryChannels` and `phaseBody.bothPlanted` in `src/internal/templates/phaseBody.ts` assemble generic articulated leg chains and two-hand carrying joint angles in degrees; optional `grips` and `keeps` wire onto the same act clock via public `AutoMovieMotionContact.hold` and `brought` (`AutoMovieMotionReach.bring`) and are omitted when absent. Kinematics lowers the recipe through `expandPhasePose` in `packages/kinematics/src/internal/staging-reading/expandPhasePose.ts` and fits it in `fitPhasePose` in `packages/kinematics/src/internal/animator/fitPhasePose.ts`; the compiler reads the group through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts`.

- satisfied: true

# src/templates/locomotion/walking/AutoMovieMotionTraversal.ts#AutoMovieMotionTraversal.stairCarry

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`stairCarry` declares one public `AutoMovieMotionPosture.phase` recipe in O(1) declaration size using `repeat: { count, cycle: [beatFor(first, false), beatFor(second, false)], last: [beatFor(first, true), beatFor(second, true)] }` and `settle`, forwarding authored `duration`, `travel: distance`, `support`, `lift` and `steps` unchanged. `rise` is bound once via `sharedNumber("@Posture/stairRise", rawRise)` and passed directly on each non-closing beat's declarative `elevation` field (omitted on closing beats), so `expandPhasePose` in `packages/kinematics/src/internal/staging-reading/expandPhasePose.ts` and `fitPhasePose` in `packages/kinematics/src/internal/animator/fitPhasePose.ts` accumulate step elevations, root progress and nosing clearance with zero local JS arithmetic or per-step expansion. `carryPosture` selects sparse upper-body carrying channels via `phaseBody.armChannels` (omitted for `"none"`), and optional `grips` wire onto the same clock via public `AutoMovieMotionContact.hold`. The compiler reads the group through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts`.

- satisfied: true

# src/templates/locomotion/walking/AutoMovieMotionTraversal.ts#AutoMovieMotionTraversal.stridePick

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`stridePick` declares one public `AutoMovieMotionPosture.phase` recipe forwarding authored `duration`, `travel: distance`, `support`, `lift` and `steps` unchanged, with `crouch` bound once via `sharedNumber("@Posture/pickCrouch", rawCrouch)` and scaled symbolically through `phaseBody.scale` and `phaseBody.negate`. Side-dependent root yaws use literal selection (`-3`/`3`, `4`/`-4`, `3`/`-3`) with zero local kinematic arithmetic, and sparse upper-body approach, dip and carry channels are assembled via `phaseBody.channel` and `phaseBody.armChannels`. When `pick` is supplied, public `AutoMovieMotionContact.handOver` and optional `AutoMovieMotionClosing.close` attach on the same clock at the penultimate pick landing `stride/land<pickIndex + 1>` and are omitted when `pick` is absent. Kinematics lowers and fits the recipe through `expandPhasePose` and `fitPhasePose`; the compiler reads the group through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts`.

- satisfied: true

# src/templates/locomotion/walking/AutoMovieMotionTraversal.ts#AutoMovieMotionTraversal.passBy

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`passBy` declares one public `AutoMovieMotionPosture.phase` recipe in O(1) declaration size using `repeat: { count, first: beatFor(first, "first"), cycle: [beatFor(first, "mid"), beatFor(second, "mid")], last: [beatFor(first, "last"), beatFor(second, "last")] }` and `settle`, with zero per-step expansion or local JS arithmetic. `sidestep` and `turn` are named once via `sharedNumber` and split symbolically with `phaseBody.scale` (`0.5`, `0.55`, `0.45`); `duration`, `travel: distance`, `support`, `lift` and `returnToLine` pass unchanged into the beat declarations. Kinematics lowers the schedule through `expandPhasePose` in `packages/kinematics/src/internal/staging-reading/expandPhasePose.ts` and fits it in `fitPhasePose` in `packages/kinematics/src/internal/animator/fitPhasePose.ts`; the compiler reads the group through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts`.

- satisfied: true

# src/templates/locomotion/walking/AutoMovieMotionTraversal.ts#AutoMovieMotionTraversal.duckWalk

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`duckWalk` declares one public `AutoMovieMotionPosture.phase` recipe in O(1) declaration size using `repeat: { count, cycle: [beatFor(first, false), beatFor(second, false)], last: [beatFor(first, true), beatFor(second, true)] }` and `settle`. `crouch` and `trunkLean` are bound once via `sharedNumber` and transformed symbolically with `phaseBody.negate` and `phaseBody.offsetBy`; side-dependent root sway and yaw (`0.03`/`-0.03`, `-4`/`4`, `4`/`-4`) use literal selection with zero local JS arithmetic, and `riseAtEnd` selects whether `settle` returns to rest or holds `lowY` and `duckChannels`. Kinematics lowers the recipe through `expandPhasePose` and `fitPhasePose`; the compiler reads the group through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts`.

- satisfied: true

# src/templates/locomotion/walking/AutoMovieMotionTraversal.ts#AutoMovieMotionTraversal.aboutFace

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`aboutFace` declares one public `AutoMovieMotionPosture.phase` recipe over three authored stepped turn beats (`beat1`, `beat2`, `beat3`) and a `settle` beat, forwarding authored `duration`, `support` and `lift` unchanged. `stepWidth` is bound once via `sharedNumber("@Posture/turnWidth", rawWidth)` and transformed symbolically with `phaseBody.scale(width, 0.5)` and `phaseBody.negate`; all direction-dependent root and target yaws (`15`/`-15`, `55`/`-55`, `90`/`-90`, `105`/`-105`, `145`/`-145`, `180`/`-180`) use literal selection by `lead === "left"` with zero local JS arithmetic. Kinematics lowers and fits the recipe through `expandPhasePose` and `fitPhasePose`; the compiler reads the group through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts`.

- satisfied: true

# src/templates/locomotion/walking/AutoMovieMotionTraversal.ts#AutoMovieMotionTraversal.balanceStep

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`balanceStep` declares one public `AutoMovieMotionPosture.phase` recipe in O(1) declaration size using `repeat: { count, cycle: [beatFor(first, false), beatFor(second, false)], last: [beatFor(first, true), beatFor(second, true)] }` and `settle`, with zero gravity, mass or equilibrium simulation. Authored `bank` and `armSpread` are named once via `sharedNumber`, counter-lean is declared symbolically as `phaseBody.scale(bank, -0.6)`, and side-alternating arm abduction offsets use symbolic `phaseBody.offsetBy(spread, swing === "left" ? 6 : -6)` and `phaseBody.offsetBy(spread, swing === "left" ? -6 : 6)` with literal selection and zero local JS arithmetic. Kinematics lowers the recipe through `expandPhasePose` and `fitPhasePose`; the compiler reads the group through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts`.

- satisfied: true

# src/templates/locomotion/walking/AutoMovieMotionTraversal.ts#AutoMovieMotionTraversal.vaultStep

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`vaultStep` composes one public `AutoMovieMotionPosture.phase` recipe with explicit authored beat phases (`0.3`, `0.65`, `1`), weights, advances, root progress and offsets, channels assembled by `phaseBody.channel` and `armChannels`, and planted/swing targets from `phaseBody.legChains`, `legPair` and `bothPlanted`. Optional `handPlant` adds one public `AutoMovieMotionContact.hold` from `vault/land1` to `vault/land2` on the same clock, and `plantHand` defaults through `otherOf(lead)`. The symbolic `phaseBody.scale(clearance, 0.2)` and `offsetBy` calls construct public staging-number sum records without evaluating numbers; no JS arithmetic or action-name table lookup is present. Kinematics lowers the recipe with `expandPhasePose` and resolves it in `fitPhasePose`; the compiler reads it through `readStaging`.

- satisfied: true


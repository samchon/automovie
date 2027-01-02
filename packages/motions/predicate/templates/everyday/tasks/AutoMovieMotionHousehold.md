# src/templates/everyday/tasks/AutoMovieMotionHousehold.ts#AutoMovieMotionHousehold.wipeSurface

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`wipeSurface` wraps `period` and `sweep` with `sharedNumber` and builds the optional `ramp` from the authored value or a symbolic `phaseBody.scale(period, 0.2)` sum. The authored `hand`, `stabilize` and key channels are mapped by `phaseBody.armValues`, `jointValue`, `offsetBy` and `scale` in `src/internal/templates/phaseBody.ts`; those helpers construct public staging-number sum records and do not evaluate a number. The cycle is one public `AutoMovieMotionPosture.groove` call with the authored period, count, ramp and key shares `0`, `0.25`, `0.5`, `0.75` and `1`; optional `grip` joins are added by `withOptionalGrips` through public `AutoMovieMotionContact.hold` on the same clock. No action-name table or local JS arithmetic is present. Kinematics lowers the cycle through `expandPhasePose` in `packages/kinematics/src/internal/staging-reading/expandPhasePose.ts` and solves the keys in `fitPhasePose` in `packages/kinematics/src/internal/animator/fitPhasePose.ts`; the compiler reads the group through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts`.

- satisfied: true

# src/templates/everyday/tasks/AutoMovieMotionHousehold.ts#AutoMovieMotionHousehold.stirVessel

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`stirVessel` wraps `period` and `radius` with `sharedNumber` and uses either the authored `ramp` or a symbolic `phaseBody.scale(period, 0.2)` sum. Each quadrature key (`far`, `rightQ`, `near`, `leftQ`) is built from literal scale factors (`-0.8`, `0.8`, `0.6`, `-0.6`, `0.5`, `-0.5`) passed to `phaseBody.scale`, `phaseBody.negate` and `phaseBody.offsetBy` in `src/internal/templates/phaseBody.ts`, choosing clockwise versus counterclockwise order by literal branch without any local JS arithmetic. The loop emits one public `AutoMovieMotionPosture.groove` with optional `AutoMovieMotionContact.hold` grips wired through `withOptionalGrips` on the same clock. Kinematics lowers the groove through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and `readSources` in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/everyday/tasks/AutoMovieMotionHousehold.ts#AutoMovieMotionHousehold.rollDough

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`rollDough` binds `period`, `stroke` and `lean` once via `sharedNumber` and supplies `ramp` or symbolic `phaseBody.scale(period, 0.2)`. Each key pose (`back`, `mid`, `out`) passes explicit literal factors (`-0.4`/`0.4`, `0.3`/`-0.3`, `1`/`-1`) into `phaseBody.scale` and `phaseBody.offsetBy` without local JS negation or arithmetic, emitting one public `AutoMovieMotionPosture.groove` with optional `AutoMovieMotionContact.hold` grips on the same clock via `withOptionalGrips`. The compiler reads the group through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and Kinematics resolves it in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/everyday/tasks/AutoMovieMotionHousehold.ts#AutoMovieMotionHousehold.chopBoard

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`chopBoard` binds `period` and `lift` once via `sharedNumber` and derives optional `ramp` symbolically with `phaseBody.scale(period, 0.2)`. The `down` key uses authored literal wrist/elbow rest angles and the `raised` key offsets them symbolically via `phaseBody.offsetBy(76, phaseBody.scale(lift, 0.55))` and `phaseBody.offsetBy(-14, lift)` with zero local JS arithmetic. It emits one public `AutoMovieMotionPosture.groove` with optional `AutoMovieMotionContact.hold` through `withOptionalGrips` on the same clock. The compiler reads the group through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and Kinematics resolves it in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/everyday/tasks/AutoMovieMotionHousehold.ts#AutoMovieMotionHousehold.rakeSweep

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`rakeSweep` binds `period` and `sweep` once via `sharedNumber` and sets `ramp` to the authored value or symbolic `phaseBody.scale(period, 0.2)`. The three keys (`ready`, `reachOut`, `pullBack`) supply explicit literal factors (selecting `0.55`/`-0.55` and `-0.385`/`0.385` by `lead === "right"`) into `phaseBody.scale` and `phaseBody.offsetBy` with zero local JS arithmetic, emitting one public `AutoMovieMotionPosture.groove` and optional `AutoMovieMotionContact.hold` grips via `withOptionalGrips` on the same clock. The compiler reads the group through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and Kinematics resolves it in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/everyday/tasks/AutoMovieMotionHousehold.ts#AutoMovieMotionHousehold.handPump

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`handPump` binds `period` and `stroke` once via `sharedNumber` and sets `ramp` to the authored value or symbolic `phaseBody.scale(period, 0.2)`. The three arm keys (`mid`, `high`, `low`) pass literal factors (`-0.22`, `-0.45`, `0.187`, `-0.85`, `0.3825`) directly to `phaseBody.scale` and `phaseBody.offsetBy` with zero local JS arithmetic, and an optional `drive` lever voice uses symbolic `sum({ value: drive.low, factor: 0.5 }, { value: drive.high, factor: 0.5 })` for its midpoint on the same `AutoMovieMotionPosture.groove` clock, with optional `AutoMovieMotionContact.hold` via `withOptionalGrips`. The compiler reads the group through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and Kinematics resolves it in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/everyday/tasks/AutoMovieMotionHousehold.ts#AutoMovieMotionHousehold.drawerReach

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`drawerReach` builds one public `AutoMovieMotionPosture.phase` recipe with the authored durations, body, support, `travel: approach`, `phaseBody.legChains`, `bothPlanted` targets and explicit authored key phases (`0.08` through `1`) and root progress/offset values; channels are public `IAutoMovieStagingPhasePose.IChannel` records assembled by `phaseBody.channel` and `armChannels`. When `drawer` is supplied, it adds public `AutoMovieMotionContact.hold` for the handle and `AutoMovieMotionPosture.play` keys for the drawer coordinate from the named actor beats on the same clock; when omitted those statements are not emitted. The function performs no local JS arithmetic and reads no action-name preset table; absent optional fields stay absent. Kinematics lowers the recipe through `expandPhasePose` and `fitPhasePose`, and `readStaging` in the compiler reads the groups.

- satisfied: true

# src/templates/everyday/tasks/AutoMovieMotionHousehold.ts#AutoMovieMotionHousehold.tablePass

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`tablePass` composes two public `AutoMovieMotionPosture.phase` groups (`giver` and `receiver`) on one clock from the authored durations, hand sides, lean and explicit key phases `0.35`, `0.65` and `1`; channel records are assembled by `phaseBody.channel` and `armChannels` without evaluating values. Optional `exchange` adds public `AutoMovieMotionContact.handOver` at `giver/offered` through `giver/taken` on the same clock; without it no handover is added. `sharedNumber` preserves draw identity for duration and lean. No local JS arithmetic or action-name table lookup is present. Kinematics expands and fits the phase recipe through `expandPhasePose` and `fitPhasePose`; the compiler reads the groups through `readStaging`.

- satisfied: true

# src/templates/everyday/tasks/AutoMovieMotionHousehold.ts#AutoMovieMotionHousehold.highSeat

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`highSeat` emits one public `AutoMovieMotionPosture.phase` recipe for either public `mode` discriminant (`"mount"` or `"dismountWalk"`). In `"mount"`, `seatHeight` is shared once via `sharedNumber` and scaled symbolically through `phaseBody.scale` (`0.55`, `-0.35`, `0.5`) across three authored keys (`gather`, `mount`, `perched`) and a `settled` key. In `"dismountWalk"`, the dismount and repeated walk steps are stated once in O(1) declaration size using `repeat: { count: count + 1, first: dismountBeat, cycle: [walkBeat(first, false), walkBeat(second, false)], last: [walkBeat(first, true), walkBeat(second, true)] }`, with literal side-selected yaw (`-3`/`3`, `4`/`-4`) and zero local kinematic arithmetic; `duration` and `travel: distance` pass unchanged so `expandPhasePose` in `packages/kinematics/src/internal/staging-reading/expandPhasePose.ts` and `fitPhasePose` in `packages/kinematics/src/internal/animator/fitPhasePose.ts` resolve all timing, stride scaling and two-bone leg IK, and `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` reads the group.

- satisfied: true


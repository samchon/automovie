# src/primitives/physics/AutoMovieArchetypeCoupling.ts#AutoMovieArchetypeCoupling.channel

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`channel` delegates to `src/internal/primitives/coupling/declareCouplingChannel.ts#declareCouplingChannel`, which returns the authored bindable `IAutoMovieRigChannel` unchanged. Its unit, nullable range, rest value, speed and tolerance pass through without defaulting or range checks; the compiler binds the values and publishes the channel. The public file imports only `@automovie/interface` and its own `coupling/` helpers. `src/primitives/physics/coupling.test.ts#coupling channel preserves unit, range, rest, optional limits and binding` checks plain, unbounded and symbolic channel declarations.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeCoupling.ts#AutoMovieArchetypeCoupling.follow

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`follow` delegates to `src/internal/primitives/coupling/declareCouplingFollow.ts#declareCouplingFollow`, emitting a `sum` coupling with the follower term at factor 1, the leader term at symbolic `-ratio` (defaulting to the documented unit ratio 1 and offset 0), and condition ranges mapped from the authored intervals. It performs no arithmetic evaluation, range solving or coordinate lookup. The model compiler and geometry evaluate the tie, and the compiler reports findings. `src/primitives/physics/coupling.test.ts#drive: follow expresses a drawn dimension and conditions at the coupling` and `src/primitives/physics/coupling.test.ts#drive: opposed gears and signed follower ratios retain their turns` check drawn, offset, conditional and signed cases.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeCoupling.ts#AutoMovieArchetypeCoupling.stroke

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`stroke` delegates to `src/internal/primitives/coupling/declareCouplingStroke.ts#declareCouplingStroke`, emitting a `stroke` coupling with the authored pair and optional symbolic travel. It calculates no travel or range; the compiler and geometry resolve the coupling. `src/primitives/physics/coupling.test.ts#drive: stroke carries both coordinates from zero by the same share` checks literal, reversed and default travel declarations.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeCoupling.ts#AutoMovieArchetypeCoupling.screw

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`screw` delegates to `src/internal/primitives/coupling/declareCouplingScrew.ts#declareCouplingScrew`, emitting a `sum` with symbolic `-pitch / 360` for the leader term and unchanged pair. No pitch conversion or position is evaluated here; geometry and the compiler resolve the law. `src/primitives/physics/coupling.test.ts#drive: screw advances the slide one signed pitch for each full turn` checks positive, negative and zero turns.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeCoupling.ts#AutoMovieArchetypeCoupling.gear

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`gear` delegates to `src/internal/primitives/coupling/declareCouplingGear.ts#declareCouplingGear`, emitting a `sum` with the authored tooth counts as integer-counted factors and zero range. Both counts pass unchanged so non-integer, zero and negative values reach compiler findings; no ratio is simplified or checked locally. `src/primitives/physics/coupling.test.ts#drive: gear teeth must be positive safe counts on both wheels` and `src/primitives/physics/coupling.test.ts#drive: opposed gears and signed follower ratios retain their turns` check invalid counts and opposite turns.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeCoupling.ts#AutoMovieArchetypeCoupling.crank

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`crank` delegates to `src/internal/primitives/coupling/declareCouplingCrank.ts#declareCouplingCrank`, emitting a `rod` coupling with the pair and the authored symbolic `crank`, `rod`, `offset` and `dead` fields spread unchanged. It solves no linkage or dead centre; the compiler and kinematics evaluate the rod law and report faults. `src/primitives/physics/coupling.test.ts#drive: a crank turns twice without a jump at either dead center`, `#drive: an offset crank keeps the rod length and returns home at the stated angle` and `#drive: a short connecting rod is reported before playback` check the law and fault preservation.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeCoupling.ts#AutoMovieArchetypeCoupling.swing

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`swing` delegates to `src/internal/primitives/coupling/declareCouplingSwing.ts#declareCouplingSwing`, emitting a `linkage` with the pair and authored point, against, along and within fields spread unchanged. No closure, sweep or sample is computed here; geometry and the compiler solve the linkage and report findings. `src/primitives/physics/coupling.test.ts#drive: a projected swing keeps the horizontal gap while the pin slides across the runner`, `#drive: a limited swing keeps the runner on its original side of the pin` and `#drive: a swing reports when the rail cannot follow the pin along the requested axis` check the compile and solving paths.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeCoupling.ts#AutoMovieArchetypeCoupling.cam

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`cam` delegates to `src/internal/primitives/coupling/declareCouplingCam.ts#declareCouplingCam`, emitting a repeating closed `table` coupling with the authored rows copied unchanged and the pair named as leader and follower. It validates no row order, height or closure; the compiler reports those faults after reading the declaration. `src/primitives/physics/coupling.test.ts#drive: a closed cam returns its pointer on successive forward and reverse turns` and `#drive: a cam rejects a last height above or below its nonzero starting height` check closed, repeating and invalid rows.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeCoupling.ts#AutoMovieArchetypeCoupling.step

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`step` delegates to `src/internal/primitives/coupling/declareCouplingStep.ts#declareCouplingStep`, emitting a `table` with rows at 0 and the authored symbolic stroke, a signed pitch expression for the smaller direction and the authored one-way tooth. No tooth progress or pitch sign is evaluated locally; geometry and the compiler own the ratchet law and findings. `src/primitives/physics/coupling.test.ts#drive: a working stroke advances one signed tooth and the return leaves the pointer there` and `#drive: a ratchet refuses a nonpositive stroke or tooth spacing` check valid and invalid declarations.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeCoupling.ts#AutoMovieArchetypeCoupling.brake

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`brake` delegates to `src/internal/primitives/coupling/declareCouplingBrake.ts#declareCouplingBrake`, emitting a `latch` locking the follower while the leader lies in the authored bindable free interval. It checks no bound ordering or state; the compiler and kinematics resolve the latch and report faults. `src/primitives/physics/coupling.test.ts#drive: the brake releases at both ends of its free interval and holds a displaced pointer outside` and `#drive: a transmission reports both faulty counts and a reversed brake interval together` check the behavior and faulty intervals.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeCoupling.ts#AutoMovieArchetypeCoupling.pin

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`pin` delegates to `src/internal/primitives/coupling/declareCouplingPin.ts#declareCouplingPin`, returning one `loop` coupling with the authored id, link or site names and held directions unchanged. It resolves no branch, link or frame; geometry and the compiler evaluate the loop and report missing names. `src/primitives/physics/coupling.test.ts#drive: a pin holds two separate shafts parallel without drawing their centres together` and `#drive: a pin reports the missing end of its loop` check the loop and missing reference findings.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeCoupling.ts#AutoMovieArchetypeCoupling.freewheel

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`freewheel` delegates to `src/internal/primitives/coupling/declareCouplingFreewheel.ts#declareCouplingFreewheel`, emitting a repeating `table` with authored ratio as the symbolic 360-degree follower value, the one-way direction and mapped while conditions. It computes no table values or engagement path; the compiler and kinematics evaluate the coupling. `src/primitives/physics/coupling.test.ts#drive: freewheel follows one way and lets the follower run ahead` checks forward, reverse and ahead behavior.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeCoupling.ts#AutoMovieArchetypeCoupling.hold

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`hold` delegates to `src/internal/primitives/coupling/declareCouplingHold.ts#declareCouplingHold`, emitting a `sum` with the held coordinate and authored value (documented 0 when omitted) and while conditions for the held coordinate and each authored interval. No hold value or condition is evaluated here; the compiler and kinematics resolve the coupling. `src/primitives/physics/coupling.test.ts#drive: hold catches only at its stated value and releases on any entry` checks release behavior and invalid threshold findings.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeCoupling.ts#AutoMovieArchetypeCoupling.notch

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`notch` delegates to `src/internal/primitives/coupling/declareCouplingNotch.ts#declareCouplingNotch`, emitting a `sum` with the authored notches expanded only into table rows `[0, ...notches]`, a count range, the while condition on the authored freed threshold and a one-way unit pitch. It does not sort or validate notches or compute the catch; the compiler and kinematics evaluate them. `src/primitives/physics/coupling.test.ts#drive: notch records the last passed notch and frees past its release` checks the behavior.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeCoupling.ts#AutoMovieArchetypeCoupling.push

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`push` delegates to `src/internal/primitives/coupling/declareCouplingPush.ts#declareCouplingPush`, emitting a `sum` whose two table rows copy symbolic `way` and `stroke` and whose range is 0 to 1. No share or push position is evaluated here; the compiler and geometry solve the law. `src/primitives/physics/coupling.test.ts#drive: push keeps the pushed coordinate at least at the pusher share` checks the terms, tables and range.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeCoupling.ts#AutoMovieArchetypeCoupling.pawl

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`pawl` delegates to `src/internal/primitives/coupling/declareCouplingPawl.ts#declareCouplingPawl`, emitting a `sum` with the authored turned coordinate, range and one-way tooth spacing, plus the turned-coordinate and mapped while conditions. It checks no range bounds or tooth values; geometry and the compiler resolve and report faults. `src/primitives/physics/coupling.test.ts#drive: pawl writes its own range into while and keeps the tooth spacing` and `#drive: a ratchet refuses a nonpositive stroke or tooth spacing` check the emitted law and invalid spacing.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeCoupling.ts#AutoMovieArchetypeCoupling.release

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`release` delegates to `src/internal/primitives/coupling/declareCouplingRelease.ts#declareCouplingRelease`, emitting the documented hidden share channel from 0 to 1 resting at 0 with the authored id. The fixed range is the operation's contract, not a hidden calculation, and no state is evaluated; `packages/compiler` and kinematics evaluate the channel. `src/primitives/physics/coupling.test.ts#drive: release is a channel from 0 to 1 resting at 0` checks the exact declaration.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeCoupling.ts#AutoMovieArchetypeCoupling.unwind

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`unwind` delegates to `src/internal/primitives/coupling/declareCouplingUnwind.ts#declareCouplingUnwind`, which composes the public `AutoMovieArchetypeMeasure` symbolic operations `difference`, `product` and `ratio` for the loss, remaining radius and most loss, and emits the interface winding formula with the authored full/core radii, retained share and unit unchanged. It solves no radius over time; `@automovie/geometry` and the compiler evaluate the symbolic expressions and formula rows. `src/primitives/physics/coupling.test.ts#drive: unwind states the retained depth and radius that remains` evaluates the symbolic values and winding declaration.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeCoupling.ts#AutoMovieArchetypeCoupling.ackermann

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`ackermann` delegates to `src/internal/primitives/coupling/declareCouplingAckermann.ts#declareCouplingAckermann`, which calls `ackermannWheel.ts` for the two sides. The helper emits symbolic interface formula terms over `"leader"` using the authored `wheelbase`, `track` and `ratio`; it evaluates no tangent, arctangent, offset or tolerance and adds no steering name. `packages/geometry/src/internal/model-runtime/formulaRows.ts` and the compiler evaluate the formula rows and error checks, while templates wire the returned terms to their own controls. `src/primitives/physics/coupling.test.ts#coupling ackermann composes a symmetric steering formula with symbolic geometry` compiles both sides and checks the independently evaluated steering angles and symmetric negative turn.

- satisfied: true

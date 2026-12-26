# src/services/AutoMovieKinematicsTieCarrying.ts#AutoMovieKinematicsTieCarrying.carry

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The rig declares the coupling order, activation conditions, direction and pitch. The caller supplies the previous states, current coordinate values and staging tolerance. The same state transition applies to every coupling with those fields.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`src/internal/joint-keeping/carryBodyTies.ts` cites the discrete play operator of Brokate and Sprekels, Hysteresis and Phase Transitions (1996), chapter 2.2. It passes the coordinate allowances to `AutoMovieGeometryRigRoomOperations.carryTies`. In `packages/geometry/src/internal/rig-room/carryTies.ts` those allowances enlarge the activation intervals before the one-way latch advances. For angular joints `missesOf` supplies a fixed 0.001 rad converted to degrees. Derive the angular allowance from the declared tolerance and check engagement on either side of the boundary.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

The caller owns the memory between readings. Geometry visits couplings in rig order, stops testing conditions at the first mismatch and emits one state per coupling. A null prior state initializes engagement from the current values. A disabled coupling has a disengaged state in its original slot.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [three calls to carry](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/kinematics/src/services/AutoMovieKinematicsTieCarrying.test.ts#L14-L82) use one hinge and slide arrangement at scales 0.05 and 10. The one-way table has no activation condition. The assertions check only that each array has length one. Check `engaged`, `at` and `caught` through forward motion, reversal and release with a different coupling and hierarchy.

- satisfied: false

# src/services/AutoMovieKinematicsTieCarrying.ts#AutoMovieKinematicsTieCarrying.valuesAt

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`joint-keeping/coordinatesAt.ts` reads the selected body's curve indices and still values, the motion's curves and the requested second and side. It needs no coupling or joint classification.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

A negative curve index selects the stored value. Otherwise `AutoMovieGeometryCubicPieceOperations.readStagedCurve` reads the coordinate's scalar cubic from the requested side of the second. The output follows the body's coordinate order.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

A single local scalar buffer serves all moving coordinates. The map over the still values creates the output and skips curve reads for stationary coordinates. It neither updates the motion nor carries a coupling state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [service test](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/kinematics/src/services/AutoMovieKinematicsTieCarrying.test.ts#L84-L106) reads from the right at one second and checks a moving turn, a still turn and a still slide at twice the scale, for scales 0.05 and 10. The compiler's [engagement test](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/compiler/src/internal/staging-compilation/nextTies.test.ts#L84-L90) reads a two-hinge chain from the right at engagement. Its [two-leg test](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/compiler/src/internal/staging-compilation/nextTies.test.ts#L138-L146) checks the follower from the left at the leg boundary and its offset from the leader at four seconds.

- satisfied: true

# src/services/AutoMovieKinematicsTieCarrying.ts#AutoMovieKinematicsTieCarrying.missesOf

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The resolved rig gives each coordinate's unit, owning link and range. A channel can state its own tolerance. The staging supplies the distance, angle and time tolerances.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`finding-placing/missesOf.ts` calls `CoordinateTolerance.allowance` per coordinate. In `least-work/coordinateAllowance.ts` a degree coordinate on a joint takes 0.001 rad converted to degrees regardless of the declared angle. Other coordinates use `coordinateTolerance`, including an explicit channel tolerance when present. Derive joint allowances from the requested angular tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

The function fills a new typed array in rig order. It calculates the permissible miss without changing the coordinate values, modifying bounds or storing any result across calls.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [allowance checks](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/kinematics/src/services/AutoMovieKinematicsTieCarrying.test.ts#L67-L74) compare the slide with the scaled distance tolerance. Both hinge allowances need only be positive and the input angle stays at 0.2 degrees. Vary angle and distance independently on unrelated rigs and compare the exact expected allowances in each unit.

- satisfied: false

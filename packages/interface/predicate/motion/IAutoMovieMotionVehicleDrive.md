# src/motion/IAutoMovieMotionVehicleDrive.ts#IAutoMovieMotionVehicleDrive.IResult

## @evidence contracts/development/common.md#meaningful-documentation

Read the prepared pose, rate, cycles and instants through `data` when the drive succeeds. A failure carries the located authored constraints in `errors` and has no motion plan.

## @evidence contracts/development/design.md#principled-representation

The result uses the shared SDK validation discriminant. A vehicle depends on the admitted links and trajectory, so an unavailable joint or physically infeasible plan cannot produce a success payload.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The payload is the existing entity motion plan. Vehicle constraints reuse the shared engine finding shape and add only a numeric feasible range when a limit gives one.

# src/motion/IAutoMovieMotionVehicleDrive.ts#IAutoMovieMotionVehicleDrive.IError

## @evidence contracts/development/common.md#meaningful-documentation

Each error names the authored input path, observed value and repair. A numeric range carries its own units and is present only when it can describe an admissible repair.

## @evidence contracts/development/design.md#principled-representation

Shared constraint fields preserve severity, rule category and an available film address. Roles are checked against the supplied rig before their pose readers are prepared. Slide diagnostics retain the engine finding and attach its witness time.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The result uses existing constraint and range types so callers can display joint bindings, motion constraints and repair bounds with the same reporting code as the engine.

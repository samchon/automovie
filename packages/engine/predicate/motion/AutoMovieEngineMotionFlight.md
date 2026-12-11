# src/motion/AutoMovieEngineMotionFlight.ts#AutoMovieEngineMotionFlight.prepare

## @evidence contracts/development/common.md#meaningful-documentation

The course reports the realized plan and failures on the same film clock.

## @evidence contracts/development/implementation.md#principled-implementation

An inadmissible phase stops the course before that phase. The preceding phases and their actual events remain playable. Without an admitted phase, the source position and attitude supply a hold. The finding carries the stopped world position and film time.

## @evidence contracts/development/implementation.md#efficient-algorithms

Each phase is prepared once. Both full and partial courses share one indexed phase reader, and reads outside the result's interval hold the terminal pose.

# src/motion/AutoMovieEngineMotionFlight.ts#AutoMovieEngineMotionFlight.along

## @evidence contracts/development/common.md#meaningful-documentation

The existing trajectory remains playable when a declared bend exceeds the bank limit.

## @evidence contracts/development/implementation.md#principled-implementation

Each failing bend reports the measured bank and its available time and world point. The attempted path still comes from the same trajectory with the same rates and marks.

## @evidence contracts/development/implementation.md#efficient-algorithms

The operation checks each declared bend once. A normal sample uses the existing trajectory sampler and analytic flight-frame conversion.

# src/motion/AutoMovieEngineMotionFlight.ts#AutoMovieEngineMotionFlight.IResult

## @evidence contracts/development/common.md#meaningful-documentation

The public flight result carries an admitted or attempted plan and any diagnosed course constraints.

## @evidence contracts/development/design.md#principled-representation

Both branches carry a real plan. Failure cannot claim successful admission.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The same flight-plan type supports ordinary entity playback of either branch.

# src/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.approachCart

## @evidence contracts/development/common.md#meaningful-documentation

The standing performer walks to a cart with two distinct handle sites. Its footfall precedes both grasps. `handlesOn` is the decisive cue and both hands reach the stationary prop without driving it. A missing site, an unsupported base or no common stance produces a refusal.

## @evidence contracts/development/implementation.md#principled-implementation

With one fixed heading, squared distance from each shoulder to its aligned wrist is quadratic in the approach distance. The selected stance is inside both reach intervals. `Step.prepareLocomote` places its feet, then `Grip.on` fits the actual two grasps over the arrived base.

## @evidence contracts/development/implementation.md#efficient-algorithms

Two measured placements determine each reach interval. The approach then prepares one walk and prepares both grips once on its arrival clock.

# src/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.holdHandles

## @evidence contracts/development/common.md#meaningful-documentation

The performer names the implement and its reachable handles.

## @evidence contracts/development/implementation.md#principled-implementation

The arms reach their assigned handle sites and retain the grip for the hold.

## @evidence contracts/development/implementation.md#efficient-algorithms

The contact fit and hold windows are prepared with the body's track once.

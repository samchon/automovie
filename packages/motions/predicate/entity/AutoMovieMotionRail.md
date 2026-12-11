# src/entity/AutoMovieMotionRail.ts#AutoMovieMotionRail.train

## @evidence contracts/development/common.md#meaningful-documentation

The command places all cars in consist order on the same film clock.

## @evidence contracts/development/implementation.md#principled-implementation

A consist can play after the chain and both trip endpoints are admitted. Its available bounds stay attached to a failed result.

## @evidence contracts/development/implementation.md#efficient-algorithms

The chain and monotone run are prepared once. The retained sampler poses each car from the supplied track frames.

# src/entity/AutoMovieMotionRail.ts#AutoMovieMotionRail.tram

## @evidence contracts/development/common.md#meaningful-documentation

The tram exposes one placed entity and its departure and arrival cues.

## @evidence contracts/development/implementation.md#principled-implementation

The one-car adapter forwards the train refusal before drawing. It otherwise exposes the actual entity and train clock.

## @evidence contracts/development/implementation.md#efficient-algorithms

The tram delegates preparation to the consist path and reads the only returned car at time.

# src/entity/AutoMovieMotionRail.ts#AutoMovieMotionRail.cableCar

## @evidence contracts/development/common.md#meaningful-documentation

The carriage follows the cable's arc distance in world metres and the guide's attitude.

## @evidence contracts/development/implementation.md#principled-implementation

A cable car inherits the fixed guide placement. A route outside the bounded path produces the named head error and no prepared carriage.

## @evidence contracts/development/implementation.md#efficient-algorithms

The mechanism guide frame and motion profile are prepared once, and the pose uses their retained readers.

# src/entity/AutoMovieMotionRail.ts#AutoMovieMotionRail.IRailResult

## @evidence contracts/development/common.md#meaningful-documentation

Each operation chooses the rail payload and reports the constraint that prevented it.

## @evidence contracts/development/design.md#principled-representation

Rail reports an admitted value or a null value with the owning chain or endpoint errors.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The same kernel error structure gives the failing input, numeric reading and the allowed range when available.

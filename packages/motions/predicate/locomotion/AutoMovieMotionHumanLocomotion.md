# src/locomotion/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.aidWalk

## @evidence contracts/development/common.md#meaningful-documentation

The actor walks with a staged floor aid and authored stations. The aid track uses the same station durations.

## @evidence contracts/development/implementation.md#principled-implementation

The support law owns the foot contacts and hand goals under the same action clock. The support pattern depends on the type of aid.

A braced station plants and loads the aid before the paired steps. One material grip stays closed through both footfalls and through unloading.

## @evidence contracts/development/implementation.md#efficient-algorithms

The authority fits the actor once to the aid path. The returned contacts and tracks are read at frame time.

# src/locomotion/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.prepareAidTrack

## @evidence contracts/development/common.md#meaningful-documentation

The aid starts in the supplied rigid world frame. Station durations and the optional offset are in seconds.

## @evidence contracts/development/implementation.md#principled-implementation

The prop's advances and pauses follow the same authored stations as the actor's gait.

## @evidence contracts/development/implementation.md#efficient-algorithms

The owner prepares the aid trajectory and its time reader once. The result samples it in the shifted film clock.

# src/locomotion/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.navigate

## @evidence contracts/development/common.md#meaningful-documentation

An authored floor mesh can be used directly or supplied after preparation. Navigation reports a failed endpoint at its world location and the start of the affected move.

## @evidence contracts/development/implementation.md#principled-implementation

The prepared mesh supplies the safe route. The ordinary gait consumes a verified reachable prefix and settles there. When the clock is too short to reach that limit, it fits a shorter stop on the same certified route. The attempt ends at `routeLimit`. With no available prefix the action holds the actual entry pose for the authored interval.

## @evidence contracts/development/implementation.md#efficient-algorithms

The motion places the walk and records its findings on the same phase clock. Path preparation and display sampling are separate stages.

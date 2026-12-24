# src/models/vehicles/land/AutoMovieArchetypeWagon.ts#AutoMovieArchetypeWagon.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

An open board bed lies on two bolsters over the axles. The front axle turns under its bolster and carries the tongue on a pin between two hounds ahead of it, and all four spoked wheels spin. No cover, brake or spring is modelled.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The front axle's lock is no angle: its turn ends where the wheel's inner edge comes beside the bed, which the compiler finds. The tongue rises until it comes under the bed as far from its hinge as the bed's front corner lies, by a declared distance law. Bed height, boards, bolsters, tongue and wheel build are dimensions, and the 1882 Army wagon only fills those its author leaves out.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The Army wagon case measures the bed as 3 ft 6 in by 10 ft inside, its front axle 6 ft 1 in ahead, its tongue as 10 ft 8 in and the travel the lock comes to. Another turns the front axle to 14° without touching the bed, and a turn to 30° is reported. Two more raise the tongue to its end, straight and turned. The wagon was reported in the last run of CI because its lock was stated against the wrong plane, so none of these has passed since.

- satisfied: false

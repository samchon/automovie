# src/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.logRoll

## @evidence contracts/development/common.md#meaningful-documentation

The performer enters lying and names a side.

## @evidence contracts/development/implementation.md#principled-implementation

The floor's lying roll owns the change of bearing surface and admits the cut after settling.

## @evidence contracts/development/implementation.md#efficient-algorithms

The template delegates the whole preparation to the same floor law used by the scene.

# src/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.turnOver

## @evidence contracts/development/common.md#meaningful-documentation

The performer enters lying and supplies the destination orientation, turn side, optional support and nonnegative hold.

## @evidence contracts/development/implementation.md#principled-implementation

Quarter-turn keys keep the entry's pelvis point. The support is the floor or the authored lying surface.

## @evidence contracts/development/implementation.md#efficient-algorithms

The floor law prepares its timed keys and support tracks before playback.

# src/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.getUp

## @evidence contracts/development/implementation.md#principled-implementation

The entered contact identifies a material seat on the floor. The first loaded stance uses the existing symmetric floor rise and acquires both foot supports before releasing the seat into the squat. A seat on a prop uses the separate raised-seat rise.

# src/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.lieOnSurface

## @evidence contracts/development/implementation.md#principled-implementation

The forward transition requires a seat bearing on the named edge. Its reverse requires a lying bearing on the named surface. Both check the entered support's prop and affordance identities before fitting any transition.

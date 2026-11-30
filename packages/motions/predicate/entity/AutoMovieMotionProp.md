# src/entity/AutoMovieMotionProp.ts#AutoMovieMotionProp.articulate

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc gives how a link's value is read from its tracks, the pendulum cycle, the launch instant, the plan's window, the rig's admission of every pose with the locked door as its example, and every refusal.

## @evidence contracts/development/implementation.md#principled-implementation

Every move is one of the engine's closed profiles, so nothing is stepped. A link's value is its latest-begun track's profile, and each track must begin where the last ended, to a relative 1e-9 of the profiles' end values. A launch is the first passing of its value inside the window where the profile moves one way, found by bisection: the move, a pendulum's first half swing, or a closer's `64 / ω`.

The rig's own forward kinematics (`AutoMovieEngineKinematics.prepareArticulatedRig`) admits every planned pose. It resolves couplings and enforces limits and interlocks, so a key's bolt unlocks a leaf exactly as the rig states it. Between track ends each profile moves one way, so the poses are read at every end and on 32 even steps between consecutive ends, and its refusal is returned at its second.

## @evidence contracts/development/implementation.md#efficient-algorithms

Each profile is prepared once and the rig once. The admission reads a bounded number of poses, 32 per interval between track ends. A pose read evaluates one profile per moved link.

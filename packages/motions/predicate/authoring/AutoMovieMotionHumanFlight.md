# src/authoring/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.velocityFromPush

## @evidence contracts/development/common.md#meaningful-documentation

The input starts at the planted mark and its seconds come from the actual push clock. The returned take-off velocity covers the same horizontal distance while keeping the ballistic height and seconds.

## @evidence contracts/development/implementation.md#principled-implementation

The stationary-start quintic advances by the take-off speed times the propulsive interval divided by its endpoint-speed limit. The ballistic side advances by the same speed times its duration. Solving their sum gives one scale on the horizontal velocity while preserving the original vertical law.

## @evidence contracts/development/implementation.md#efficient-algorithms

The primitive prepares the propulsion share and combines the two clocks in closed form once. It reads neither the rendered body nor a sampled path.

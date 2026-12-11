# src/authoring/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.velocityFromPush

## @evidence contracts/development/common.md#meaningful-documentation

The input starts at the planted mark and its seconds come from the actual push clock. The returned take-off velocity covers the same horizontal distance while keeping the ballistic height and seconds.

## @evidence contracts/development/implementation.md#principled-implementation

The stationary-start quintic advances by the take-off speed times the propulsive interval divided by its endpoint-speed limit. The ballistic side advances by the same speed times its duration. Solving their sum gives one scale on the horizontal velocity while preserving the original vertical law.

## @evidence contracts/development/implementation.md#efficient-algorithms

The primitive prepares the propulsion share and combines the two clocks in closed form once. It reads neither the rendered body nor a sampled path.

# src/authoring/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.measureRotate

## @evidence contracts/development/implementation.md#principled-implementation

The ballistic course uses the height of the requested terminal support, measured relative to the body's centre of mass. A body landing reads the lowest exterior collider in that attitude. Preparation checks the actual solved endpoint against the same support and returns a located finding if the course misses.

## @evidence contracts/development/implementation.md#efficient-algorithms

Body exterior measurement is prepared only for a named body landing. It runs at the requested and solved terminal poses and stays out of the playback path.

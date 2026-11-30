# src/entity/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.conveyor

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc gives the band travel, the level treads, the rail points, the tread cycle, EN 115-1's speed and incline bounds with their source, and every refusal.

## @evidence contracts/development/implementation.md#principled-implementation

Every tread rides the engine conveyor (`AutoMovieEngineMotionConveyor`) at the one travel `direction · speed · (t − epoch)`. Treads and rails therefore cannot drift apart, which is EN 115-1's coupling of the handrail to the step band. A rail point is the tread under it offset across and up. The bounds come from the standard's table: 0.75 m/s up to 30 degrees, 0.5 m/s to 35 degrees, and walkways to 12 degrees and 0.75 m/s.

## @evidence contracts/development/implementation.md#efficient-algorithms

The conveyor's arc table is prepared once. A tread read is one station search and one placement.

# src/entity/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.swing

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc gives the pendulum frequency, the half-swing cosine between turning points, the pumping rule with its source and cap, the cycle and instants, and every refusal.

## @evidence contracts/development/implementation.md#principled-implementation

The seat is the simple pendulum of the seated length. Each half swing runs `(a + b) / 2 + ((a − b) / 2) cos(ω τ)` between its turning points, so the seat is still at each turning point. A pumped half swing widens by the increment, as Wirkus, Rand and Ruina's seated pumping does, capped at 59 degrees.

## @evidence contracts/development/implementation.md#efficient-algorithms

The turning points are listed once; a read is one division and one cosine.

# src/entity/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.elevator

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc gives each trip's sequence (doors shut, ride on the rated S-curve, doors open), the door profile, the instants and every refusal.

## @evidence contracts/development/implementation.md#principled-implementation

The car rides the engine's seven-segment jerk-limited profile between landings (Biagiotti and Melchiorri, section 3.4), so its speed, acceleration and jerk stay within the rated caps. The doors move on the minimum-jerk share and are shut from departure to arrival. A trip may not start before the previous doors are open, so the car never moves with them open.

## @evidence contracts/development/implementation.md#efficient-algorithms

Each trip's profile is prepared once; a read scans the trips, a handful, and evaluates one profile and one share.

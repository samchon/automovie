# src/entity/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.drive

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc covers:

- what the plan holds: its window, which sprung plans extend to infinity, and that every value is a pure function of film seconds;
- each variant: the column and knuckles, ground fit, suspension and road-load pedals of an Ackermann car; the wheels of a differential vehicle; the lean, contact-path fork with countersteer, gear choice and corner freewheel of a single-track vehicle; the stroke, slips and feathering of a hull, with the surge it leaves out and why;
- the published cycles and instants;
- every refusal, with the field it names;
- the sources: Rajamani, Cossalter, SAE J1263, the cadence review, Cycling Weekly's cornering technique, World Rowing and Rowing Canada.

## @evidence contracts/development/implementation.md#principled-implementation

The law composes engine closed forms over a planned course; nothing is stepped.

- **Steering.** The column is the ratio times the bicycle model's angle from `AutoMovieEngineMotionVehicle.ackermann`, at the chassis's curvature, flipped on a reversed stretch. The lock admits every bend first, by the closed-form least radius `hypot(L / tan(lock / ratio), rear)`.
- **Wheels.** Each wheel rolls the course's progress plus the integral of `speed (k − 1)`, `k` its path ratio from `AutoMovieEngineMotionVehicle.rate`, corrected for grade. The integral uses five-point Gauss-Legendre on every knot interval cut in four, with prefix sums. On a straight `k` is exactly 1, so spin is exactly the distance over the radius. Cycles count the unsigned roll, so they never fall.
- **Lean and fork.** The lean is `AutoMovieEngineMotionVehicle.lean` with the tyre's crown correction. The fork is `AutoMovieEngineMotionVehicle.fork` at the contact path's curvature `κ − h φ'' / (v² cos φ)`, from the point-mass roll balance (Cossalter, chapter 1). `φ''` is closed form: the chain rule through `u = v² κ / g` over the course state's speed, acceleration, jerk, curvature and its two rates along the path, and through the tyre's crown correction. On a Bloss easement this gives a finite countersteer at the bend's entry and the steady fork on the arc. The fork is held at its joint's stops.
- **Pedals.** The asked acceleration is the speed's gain plus SAE J1263's road load, so a steady speed holds the accelerator and a loss within the coast-down releases both pedals. Standing still, each pedal takes its hold.
- **Body.** A surface fits the body by `AutoMovieEngineMotionGroundFit`, its residuals giving the struts. `AutoMovieEngineMotionSuspension` springs it under the chassis's acceleration `(sign v² κ, 0, sign a)`, with the course's knots as breaks, so it is exact on the piecewise-smooth drive.
- **Chain.** The rider shifts where the wheel's speed crosses the geometric mean of adjacent gears' preferred speeds. The crank stops through coasts and through corners at or past the strike lean. Before such a corner it is corrected by less than half a turn on a minimum-jerk share over its last revolution, so the outside pedal is down and the crank never turns backward.
- **Oars.** The stroke phase is distance over stroke. The drive takes Kleshnev's share at the stroke rate. The sweep runs from the catch to the finish and back on the engine's minimum-jerk share, so the oar is still at each end. Depth follows the sweep by the catch and release slips, and feathering oars turn flat as the blade rises and square as it comes down, so it enters square.

## @evidence contracts/development/implementation.md#efficient-algorithms

Admission and preparation run once:

- each wheel's prefix integrals;
- the chain's still windows, gear segments and parks;
- the oars' catches;
- the suspension's prepared oscillator;
- the ground fit's probe.

A pose read costs:

- one course read;
- one partial five-point quadrature per wheel;
- closed forms for steering, lean, the countersteer, pedals and oars;
- a binary search over gear segments.

Instants and cycle inverses are bisections to binary64 on monotone functions, with a fixed bound.

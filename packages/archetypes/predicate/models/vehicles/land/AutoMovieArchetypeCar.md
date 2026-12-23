# src/models/vehicles/land/AutoMovieArchetypeCar.ts#AutoMovieArchetypeCar.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Sedan, hatchback, van and pickup share a cabin whose doors, windows, seat backs, pedals, steering and lids move, over four wheels that steer, spin and bounce inside their wheelhouses. Floors are notched there, side panels carry arches, and a rear door's lower corner gives way to the arch. A cockpit adds mirrors, brake and gear controls, a key or a start button, a brake lever or button, and what holds a belt: reel, guide, anchor and an open buckle. The belt itself is a tongue of its own model and a movement line. No engine and no windscreen glass are drawn, and the bonnet between the front wheelhouses is a solid block.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Road wheels follow the steering wheel by an Ackermann relation that names ratio and wheelbase; the compiler tabulates it. Linear rows keep each arch between bumper, door, belt and rear panel, and a rear door's cut is a line cast from a tangent of the arch to the floor and to the door's end. Where a van's or pickup's last seat stands is a cast from its backrest at full recline to the partition. A latch's cup, a pedal's guide and the room behind a horn or button grow with their travel. Class sizes come from one catalogue row, and the body's and cabin's sizes from a reference per class that the author can replace.

What is not kept: a steered tyre's room in its wheelhouse. `CAR_BODY_REFERENCE.ts` gives a front wheelhouse a depth authored to be wide enough at full lock, and no row holds it for another tyre, ratio or lock. `declareCarArches.ts` marks the place; an admission of clearance over the ranges of several joints replaces the authored depth.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Cases read the gap round each of the four wheels of every class at rest, at full bump and at both steering locks, close the rear doors over the arch with their windows down, and refuse a wheelhouse, an overhang, a door, a belt, a bed or a window without room for the wheel. Others keep reclined backs off the partition, a van's pressed pedals out of its bonnet and a manual cockpit's levers, stalk, belt holders and doors apart at both ends of their travels, short and long, and look into every buckle. Unit tests draw whole catalogue rows over 100 seeds, set the pedals on their 60° plane, fit cushions inside the door openings and refuse a tyre on a car with one.

What is unproven: no case of this page has run since the wheelhouses, the cabin's sizes and the controls' travels changed. `carWheelCases.ts` and `carCockpitCases.ts` hold the cases; a run that passes repairs this section.

- satisfied: false

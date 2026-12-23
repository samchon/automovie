# src/models/vehicles/land/AutoMovieArchetypeCar.ts#AutoMovieArchetypeCar.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Sedan, hatchback, van and pickup share a cabin whose doors, windows, seat backs, pedals, steering and lids move, over four wheels that spin on their own suspension. A cockpit adds mirrors, brake and gear controls, a key or a start button, a brake lever or button, and what holds a belt: reel, guide, anchor and an open buckle. The belt itself is a tongue of its own model and a movement line. No engine and no windscreen glass are drawn, and the bonnet under its lid is a solid block.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Road wheels follow the steering wheel by an Ackermann relation that names ratio and wheelbase; the compiler tabulates it. Where a van's or pickup's last seat stands is a cast from its backrest at full recline to the partition. Class sizes come from one catalogue row, and the author measures the cabin's equipment. A buckle's mouth is the reference tongue's blade with 1 mm of room on each side, both read from one table.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Cases keep reclined backs off the partition and carry a manual cockpit to both ends of its travels without contact between levers, stalk, belt holders and doors, and look into every buckle. One case presses the start and parking-brake buttons to the end of their travels. Unit tests draw whole catalogue rows over 100 seeds, set the pedals on their 60° plane, fit cushions inside the door openings and refuse a tyre on a car with one.

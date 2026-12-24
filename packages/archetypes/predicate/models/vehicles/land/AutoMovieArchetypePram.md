# src/models/vehicles/land/AutoMovieArchetypePram.ts#AutoMovieArchetypePram.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A bassinet of a floor and four walls stands on four legs, with a push bar behind it. The bed lies on the floor between the walls, and the rear axle offers a step for the foot that tips the pram. Each spoked wheel spins about its axle. A front wheel hangs on one arm beside it, which turns about an upright pin over the wheel, unless the author fixes the front wheels on one axle. A hood of three gores, when given, folds forward over the end of the bed. Two things the compiler cannot yet do are named in a `@todo` on `createPramArchetype`: no running gear lets the front wheels follow the way the pram goes, and a pressed brake pedal holds no wheel.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Length, width, handle height, both wheel sizes and mass lie in the bands of one Bugaboo pram, or the author states a specimen's own. The overall length and width run over the wheels and the push bar, and the bassinet, the axles and the legs take what those leave, each by a stated sum of dimensions. The author states clearance, depth, floor, reach and grip, the hood's reach and cover, and the size and stroke of a brake pedal. Wall, tyre, rim, spoke and trail have authored defaults the author may override. The pedal's thickness, the hood's cloth, the hub's wall and the room beside a wheel are named constants that say they are authored. Linear rows leave the bassinet its inside, keep the rear wheels under the bar's reach, give each wheel its spokes and let the front wheels turn under the bassinet.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Seeded cases of the product and one of a specimen measure the whole pram from end to end and side to side against its stated length and width, and stand the bar at its handle height. The specimen's wheels keep clear of the legs beside them, at rest, with the front wheels fixed, and with the front wheels turned a quarter round, when they also clear the bassinet, the rear wheels and each other. The hood stands at its reach when open and low when folded. One case each is reported for a missing size, a bar that leaves no bassinet, wheels as wide as the chassis, rear wheels behind the bar, front wheels that cannot turn under a low bassinet and wheels too small for spokes. The pressed brake's toe place lies below its axle. A unit test keeps bar and bed 10 cm inside the drawn width. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false

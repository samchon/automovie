# src/models/vehicles/land/AutoMovieArchetypePram.ts#AutoMovieArchetypePram.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

An open bassinet of a floor and four walls stands on four legs over two axles, with a push bar behind it. The bed lies on the floor between the walls, and the rear axle offers a step for the foot that tips the pram. Each wheel spins about its axle; none swivels. A pram given brake figures hinges a pedal on the rear axle, and pressing it holds no wheel. There is no hood.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Length, width, handle height, both wheel sizes and mass lie in the bands of one Bugaboo pram, or the author states a specimen's own. The overall length and width run over the wheels and the push bar, and the bassinet, the axles and the legs take what those leave, each by a stated sum of dimensions. The author states clearance, depth, floor, reach and grip, and the size and stroke of a brake pedal. The thickness of walls and pedal are fixed design sizes. Three linear rows leave the bassinet its inside and keep the rear wheels under the bar's reach.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Seeded cases of the product and one of a specimen measure the whole pram from end to end and side to side against its stated length and width, and stand the bar at its handle height. The specimen's wheels turn clear of the legs beside them, and one case each is refused for a missing size, a bar that leaves no bassinet, wheels as wide as the chassis and rear wheels behind the bar. The pressed brake's toe place lies below its axle. A unit test keeps bar and bed 10 cm inside the drawn width.

What is unproven: `pramCases.ts` and `structureModels.test.ts` have not run since the overall sizes, the spins and the specimen came in; a run that passes repairs this section.

- satisfied: false

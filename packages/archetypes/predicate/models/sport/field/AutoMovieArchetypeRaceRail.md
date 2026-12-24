# src/models/sport/field/AutoMovieArchetypeRaceRail.ts#AutoMovieArchetypeRaceRail.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

One post and one length of rail are declared as a unit, and the compiler repeats it round an oval lap. It works out how many fit and where each one stands.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The lap, the turns' radius, height, post and spacing are the author's; a lap left out is one mile, the main track of Churchill Downs. Weight is given for one unit, so a longer lap weighs more.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The case takes turns of 150 m and measures the straights two radii apart, the rail at its height and the lap starting at the foot of the first post. A half-mile track must come out as long as its lap leaves it, and a lap shorter than its two turns is reported. The last two were written with this source and have not run.

- satisfied: false

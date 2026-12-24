# src/models/sport/equipment/AutoMovieArchetypeRunnerSled.ts#AutoMovieArchetypeRunnerSled.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Two runners with curled fronts carry a deck on three knees each. The steering bar turns about its middle, and each half of it has a place for a foot.

What is missing: the bar bends no runner, so the sled keeps its line when the bar turns. The joint `steering` in `declareRunnerSled.ts` waits for a beam that yields, as its tag there says.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Three catalogued models carry length, width, height and weight whole, or an author's own sled states all four. What the catalogue leaves out is the author's, and only the end knees' place and the bar's turn have an authored value of their own. The knees' height is what the sled's height leaves between runner and deck. The bar is as thick as the deck because both are cut from one board.

Named relations on the finished shapes keep the runners and the knees apart, every knee on its runner and under the deck, the rails on the deck, the feet on the bar and the turned bar clear of the deck. Two rows are left: the knees have a height, and the end knees stand on either side of the middle one.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The 54 inch model's case measures that length from deck to bar, thirteen pounds of weight and a deck 6.5 inches over the snow. A child's sled of an author's sizes is measured from end to end and across, with its knees, its rails and both foot places. Turned to its stop, the bar carries one foot's place ahead of the other. Eleven sleds are reported, among them a listed one given another weight.

What is unproven: `glidingCases.ts` has not run since the relations came in; a run that passes repairs this section.

- satisfied: false

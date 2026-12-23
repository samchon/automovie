# src/models/gym/AutoMovieArchetypeBarbell.ts#AutoMovieArchetypeBarbell.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A men's or a women's bar carries one stack of discs on each sleeve, or none, and offers each sleeve a seat for loose plates. Its shaft is cut into pieces so that each hand closes on one of them. Each sleeve turns with its load on a bearing of its own, and either end of the bar can be set in a landmine. The compiler joins the pieces, turns the sleeves and weighs the whole. The shaft does not bend: `src/internal/load-models/declareBarbell.ts` names the engine's elastic rod, which replaces its stiff pieces.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

A stack is one tube as thick as the author says, not a sum over plates; separate plates stand on the sleeves as models of their own. The weightlifting rules size the bar, and the author may state another length, shaft, collar or sleeve in place of each. Bounds and constraints written by hand in `src/internal/load-models/createBarbellArchetype.ts` keep the hands inside the collars and the stacks on the sleeves; geometry's relation between parts replaces them.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The gym cases weigh a 20 kg bar with 12.5 kg a side and a bare 15 kg one, and centre each held piece on its hand. Unit tests load the discs outward from the collars, refuse a stack too long for its sleeve, turn one sleeve a quarter while the grips stay, and build a bar of another make at every size its author states. The test of loose plates reads where each sleeve seats the next one, and the landmine's test reads both ends. Until continuous integration runs them on this source, the section stays open.

- satisfied: false

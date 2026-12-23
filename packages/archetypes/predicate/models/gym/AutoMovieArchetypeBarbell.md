# src/models/gym/AutoMovieArchetypeBarbell.ts#AutoMovieArchetypeBarbell.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A men's or a women's bar carries one stack of discs on each sleeve, or none, and offers each sleeve a seat for loose plates. Its shaft is cut into pieces so that each hand closes on one of them. Each sleeve turns with its load on a bearing of its own, and either end of the bar can be set in a landmine. The compiler joins the pieces, turns the sleeves and weighs the whole. The shaft does not bend.

- satisfied: false

The part that is missing: a heavy load bows the shaft, and `src/internal/load-models/declareBarbell.ts` declares it rigid. The repair is a bend over the shaft pieces with a measured stiffness, which needs one bar in place of the three pieces.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

A stack is one tube as thick as the author says, not a sum over plates; separate plates stand on the sleeves as models of their own. Two constraints keep the hands inside the collars and the stacks on the sleeves. The distance between the collars and the sleeve's thickness are constants of the weightlifting rules in `src/internal/load-models/BARBELL_BETWEEN.ts` and `BARBELL_SLEEVE.ts`, so a bar of another build cannot be stated.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The gym cases weigh a 20 kg bar with 12.5 kg a side and a bare 15 kg one, and centre each held piece on its hand. Unit tests load the discs outward from the collars, refuse a stack too long for its sleeve, and turn one sleeve a quarter while the grips stay. The test of loose plates reads where each sleeve seats the next one, and the landmine's test reads both ends. The three last tests are written and not run.

- satisfied: false

# src/models/sport/equipment/AutoMovieArchetypeCricketBat.ts#AutoMovieArchetypeCricketBat.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Four level sections make the blade: the toe, the swell where it is thickest, the start of the shoulders and the handle's foot. Between them run a face rounded to its sides, two edges and a back that rises to the spine, and the face bows back from toe and shoulders to the swell. The round handle stands on the blade. The sections and their order are declared here, and the solid, its balance and the place of the stroke on the bowed face are found by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Where the author says nothing the bat takes the greatest length, width, depth and edge the Laws allow, and authored figures for its toe, swell, shoulders, camber and bow, all in `REFERENCE`. Three shares follow from other sizes until the author states them: the blade is 48% of the length, the spine 15% and the face's flat middle half of the width. Toe and shoulder keep the edge's share of their own thickness. Handle and weight have no reference and are asked for.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`strikingCases.ts` measures the largest legal bat, a youth's bat with every size stated, and three refusals: a bat too long, a handle over 52% and a blade without a spine. They are written and have not run.

- satisfied: false

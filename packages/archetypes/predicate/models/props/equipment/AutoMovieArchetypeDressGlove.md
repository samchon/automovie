# src/models/props/equipment/AutoMovieArchetypeDressGlove.ts#AutoMovieArchetypeDressGlove.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A hollow cuff and palm, a web with four finger openings and five domed stalls make a left or a right glove in leather, knit or medical film. Sizes come from the author; the solid, its cavity and its mass are the compiler's. Each kind has its own surface material. Each finger bends toward the palm at three joints and the thumb at two. The lengths between them are stiff and open at the back of a bend, because no shell gives; `createDressGloveArchetype.ts` marks the place, where a sheet that the hand moves replaces them.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The author gives the hand's measures, and finger lengths, joints, bends and the thumb's angle are inputs of the build with authored defaults, not a measured hand's. Four fingers fill the palm's width by the shape of a glove. Four constraints in `createDressGloveArchetype.ts` keep the stalls within the palm and longer than their ends. They are particular to this model and leave when a general check reports the same sizes.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Nothing closes the way from the cuff into the palm or from the palm into the middle finger, and each hand's thumb stands out on its own side. The cuff is as deep as stated. A palm thinner than its finger stalls or deeper than wide, a stall that is all wall and a little finger that is all tip are reported. A bent finger and thumb and a smaller glove have not run yet.

- satisfied: false

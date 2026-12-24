# src/models/gym/AutoMovieArchetypeWoodenDummy.ts#AutoMovieArchetypeWoodenDummy.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A trunk with three arms and a bent leg is struck and blocked on five surfaces. A mount carries the trunk on two slats between two floor posts, and arms with play turn a little about their roots, both as the author states them. The slats do not give under a strike: `src/internal/training-apparatus/declareWoodenDummy.ts` names the engine's elastic rod, which replaces the stiff slats.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Heights step down from the shoulder by the author's two drops, and reaches start at the trunk's radius. The trunk reaches below the leg as far as the author says, or as far as the leg is thick. The leg's surface faces square to the lower leg, whose slope follows from the knee's height and its reach. A post ends level with the upper slat's top. The model states that arms, leg, slats, trunk and posts keep apart, also at the ends of the arms' play, and that arms and leg are rooted in the trunk. Two rows in `src/internal/training-apparatus/createWoodenDummyArchetype.ts` still lead the slats through the trunk; a relation of geometry for a part that crosses another replaces them.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A mechanism test keeps each arm's contact on its top rim at two shoulder heights. Unit tests build two dummies, hang one trunk on slats that pass through it from post to post, turn each arm up, down and aside while the others stay, and report eight layouts whose parts would meet, miss the trunk or be rooted outside it. The gym case reads the trunk's height, stands the leg on the floor and turns the trunk's face to +Z. Until continuous integration runs them on this source, the section stays open.

- satisfied: false

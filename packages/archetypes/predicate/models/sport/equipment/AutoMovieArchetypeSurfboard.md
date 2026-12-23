# src/models/sport/equipment/AutoMovieArchetypeSurfboard.ts#AutoMovieArchetypeSurfboard.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

One flat rectangular board stands for a surfboard, with no rounded outline, rocker or fins. It has a deck, a carry grip and both lower rails, the left one on the left of a surfer who faces the nose. A rider's places are declared on the deck only when the author gives their distances, so the board needs no rider.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The feet, the palms and the chest go where the author measures them from the middle. Each patch is an authored share of the board.

Six constraints in `createSurfboardArchetype.ts` keep the patches on the deck and the palms apart, by sums over those shares that are particular to this board. The repair is a general check in the compiler that a site lies wholly on its face; the sums stay until it refuses the same distances.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The gliding cases lay the board flat at its length, put seven of the rider's distances where the author does, find each rail on the side of its palm and open the carry grip as wide as the board is thick. A board without a rider keeps its whole deck. One palm distance alone and a foot past the nose are refused.

- satisfied: true

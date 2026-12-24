# src/models/sport/equipment/AutoMovieArchetypeSurfboard.ts#AutoMovieArchetypeSurfboard.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A shortboard has a level deck, a nose and a tail that narrow, thin and bend up, round rails and, where its author asks for them, one, two or three fins. It has a carry grip and both lower rail edges, the left one on the left of a surfer who faces the nose. A rider's places are declared on the deck only when the author gives their distances, so the board needs no rider.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Length, width and thickness are one of the maker's three boards or the author's own. The outline, the bend, the patches and the fins are dimensions that an authored share or reference holds until the author states them. The feet, the palms and the chest go where the author measures them from the middle. A relation keeps every patch on the level deck. The two palms are kept side by side by a row on their distance and width: geometry's relation `apart` finds no depth between sites that overlap in one plane, and `src/internal/wearable-geometry/createSurfboardArchetype.ts` names the one that replaces the row.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The gliding cases lay a maker's board flat at its length, put seven of the rider's distances where the author does and open the carry grip as wide as the board is thick. A second board has its author's sizes, a bent nose and tail and three fins, each measured. Reported are a foot, palms or a deck that leave the level part, palms that meet, a nose that dips, a rail rounder than the board and a maker's board with a length of its own. The cases are written and have not run.

- satisfied: false

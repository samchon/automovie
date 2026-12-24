# src/models/props/equipment/AutoMovieArchetypeDie.ts#AutoMovieArchetypeDie.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A die is one plastic cube with bevelled edges and its pips painted on, one on top and opposite faces adding to seven. Rolling it is the solver's.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Side, edge, pip and pip spacing are inputs. The common 16 mm fills the side, and authored shares of it, declared as laws, fill the rest. The die's mass has to be weighed and given. Two rows divide the side: half of it among spacing, half a pip and the bevel, and a spacing between two pips.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A test centres the 16 mm cube over its lower face and matches its pinch and stacking sockets to that side. Another finds each number's pips on its own face of a 20 mm die. A case builds a die of 25 mm, and two report pips over the edge and pips that merge. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false

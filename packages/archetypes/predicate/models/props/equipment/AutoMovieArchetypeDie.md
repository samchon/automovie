# src/models/props/equipment/AutoMovieArchetypeDie.ts#AutoMovieArchetypeDie.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A die is one plastic cube with bevelled edges and its pips painted on, one on top and opposite faces adding to seven. Rolling it is the solver's.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Side, edge, pip and pip spacing are inputs. The common 16 mm fills the side, and authored shares of it, declared as laws, fill the rest. The die's mass has to be weighed and given. Two rows keep the pips on the flat of a face and apart from each other. They are written by hand, and the `@todo` beside them in `createDieArchetype.ts` names the relation that replaces them.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A test centres the 16 mm cube over its lower face and matches its pinch and stacking sockets to that side. Another finds each number's pips on its own face of a 20 mm die. A case builds a die of 25 mm, and two refuse pips over the edge and pips that merge. All but the first have not run.

- satisfied: false

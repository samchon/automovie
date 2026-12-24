# src/models/props/tool/AutoMovieArchetypeForestAxe.ts#AutoMovieArchetypeForestAxe.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A steel head with its own weight tops a wooden handle whose thickness is not stated. The declaration names the wood's density and asks the compiler for the thickness that makes the handle weigh the rest of the axe.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The ranges come from one maker's catalogue, the author's own sizes take their place, and the author measures how far the poll stands behind the handle. The head keeps its thickness over 35 parts in a hundred of its length and thins to 1 mm at the edge by authored choice. The handle is straight where the real one is gently curved: the compiler sizes no curved bar by its weight, and the source marks the place.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Two hundred seeds stay inside the catalogue's ranges, the edge looks forward a head's length from the poll, and a head weight the author fixes is taken as it is. `AutoMovieArchetypeForestAxe.test.ts` builds an axe of an author's sizes and wood, lays a line beside the thin bit and through the cheek, and reports a bit thicker than the poll. Those parts are written and not run.

- satisfied: false

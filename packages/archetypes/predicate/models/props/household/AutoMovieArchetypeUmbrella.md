# src/models/props/household/AutoMovieArchetypeUmbrella.ts#AutoMovieArchetypeUmbrella.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Open, the canopy is a flat disc under the shaft's top. Furled, bare ribs hang from the notch and follow the runner through a `slider-crank` law, whose angles the compiler solves. The furled form has no cloth, and the open one no moving ribs.

What is broken: `open` picks one of two models in `src/internal/handheld-accessories/createUmbrellaArchetype.ts`, where one umbrella should open and close by its runner. The repair is one form whose ribs carry the canopy. The compiler has no cloth that folds between ribs, so a furled canopy cannot be shown until it has one.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The rib's length is an `incline` law from the canopy's radius and the opened droop. Crank and rod are authored shares of that rib, and grip diameter must be given.

What is fixed: the lengths of the handle and the runner, the shaft's and the runner's radii, the canopy's thickness, the count and thickness of the ribs, how far they open, the stretcher's shares and the colours stand as constants beside `createUmbrellaArchetype.ts`, and no author can state another. The repair makes each a parameter with today's value as its default.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Tests take both catalogued models whole, close the hand on the 120 mm handle, furl the ribs on the runner and span the full canopy when open. The canopy cases run the mechanism.

What is not tested: a length, a canopy or a mass that the author states in place of the catalogue's. Of the refusals only the grip diameter's is.

- satisfied: false

# src/templates/vehicles/AutoMovieArchetypeCart.ts#AutoMovieArchetypeCart.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeCart.part` delegates to `src/internal/templates/transport/part-templates/land/declareAnyCartPart.ts#declareAnyCartPart`. For `trolley` and `wheelbarrow`, `src/internal/templates/declareHandCart.ts#declareHandCart` removes the kind and passes the remaining measurements, choices and drawings to `AutoMovieArchetypeShoppingTrolley.part` or `AutoMovieArchetypeWheelbarrow.part`. The hand cart helper imports the cart namespace only for its parameter type. `declareCartPart` handles the default horse cart, other drawn carriers and `own`. It binds authored dimensions on `uses.drawn` and forwards the carrier’s controls, sites, ports and rolling bands. Geometry evaluates the constraints and dimensions.

- satisfied: true

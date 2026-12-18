# src/sport/ball/AutoMovieArchetypePuck.ts#AutoMovieArchetypePuck.create

## @evidence ../../../../src/sport/ball/AutoMovieArchetypePuck.ts#AutoMovieArchetypePuck.create

The puck family declares one flat cylinder on the ice, its grip, top and striking rim, and its rubber mass and sliding resistance.

`create` returns what `packages/archetypes/src/internal/ball-equipment/createPuckArchetype.ts#createPuckArchetype` returns. That draws diameter, thickness and mass with `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` from the request `packages/archetypes/src/internal/ball-equipment/drawBall.ts#drawBall` states, which lists every kind's bands as data so that another kind's dimension is refused, declares with `packages/archetypes/src/internal/ball-equipment/declarePuck.ts#declarePuck` and `packages/archetypes/src/internal/ball-equipment/declareBallSites.ts#declareBallSites`, and compiles with `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

The cylinder and the physics take the drawn figures. For the grip, `declareBallSites` asks `AutoMovieCoreModelCompiler.fits` whether the diameter exceeds `BALL_BUILD_TWO_HANDS`, keeping the power grip at equality. `AutoMovieCoreModelCompiler.derive` gives the cylinder's radius, the rolling figure is a read constant, and the rim's frame and the inertia are left to the model compiler.

# src/sport/equipment/AutoMovieArchetypeOvalBall.ts#AutoMovieArchetypeOvalBall.create

## @evidence ../../../../src/sport/equipment/AutoMovieArchetypeOvalBall.ts#AutoMovieArchetypeOvalBall.create

This declares the rugby ball and the American football as one round-ended strut lying along X, with a grip and a top, and returns it compiled.

The chain is `packages/archetypes/src/internal/ball-equipment/createOvalBallArchetype.ts#createOvalBallArchetype`, a membership check that refuses a kind that is not oval through `packages/archetypes/src/internal/seeded-parameters/refuseArchetypeVariant.ts#refuseArchetypeVariant`, the draw request of `packages/archetypes/src/internal/ball-equipment/drawBall.ts#drawBall`, which lists every ball kind's bands as data, the draw by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw`, the declaration by `packages/archetypes/src/internal/ball-equipment/declareOvalBall.ts#declareOvalBall` using `packages/archetypes/src/internal/ball-equipment/declareBallSites.ts#declareBallSites`, and `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

For the grip, `declareBallSites` uses `AutoMovieCoreModelCompiler.fits` with an open lower bound of `BALL_BUILD_TWO_HANDS` on the short diameter to select two hands. The strut's two ends sit one short radius inside the drawn length, laws `AutoMovieCoreModelCompiler.derive` evaluates from the length and the diameter, as it does the strut's radius. `stands: true` asks the compiler to rest the ball on the floor, so the family states no height.

# src/motion/AutoMovieEngineMotionPath.ts#AutoMovieEngineMotionPath.prepare

## @evidence contracts/development/implementation.md#principled-implementation

Point and tilt errors are collected before baking a path. With enough distinct points, the initial segment supplies the tangent that tests the up direction even when the tilt count is wrong. Coincidence and up findings carry the associated path point.

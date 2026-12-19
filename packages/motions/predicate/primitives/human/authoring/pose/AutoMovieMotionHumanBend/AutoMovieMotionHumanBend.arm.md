# src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.arm

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanReachPreset declaration { type: "preset", preset } for the caller's named elbow preset, with no helper and no computed value; the Motion compiler solves the elbow placement when preparing the reach.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The arm preset function constructs only that literal declaration from its parameter and reaches no solver, fit or renamed internal calculation; the elbow outcome is left to the Motion compiler's reach service.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBend.arm declares: Returns the IAutoMovieMotionHumanReachPreset declaration { type: "preset", preset } for the caller's named elbow preset, with no helper and no computed value; the Motion compiler solves the elbow placement when preparing the reach. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.test.ts ("arm selects the named elbow preset for the same reach") checks the returned preset declaration, compiles hang and akimbo reaches through the public compiler to the same world target with the right palm within 6 cm, checks different preset names produce different declarations, and checks a repeated akimbo reach places the elbow identically.
